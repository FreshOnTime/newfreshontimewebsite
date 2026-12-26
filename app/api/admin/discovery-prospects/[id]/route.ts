import type { NextRequest } from 'next/server';
import { z } from 'zod';
import prisma from '@/lib/prisma';
import { requireAdmin, checkRateLimit, validateOrigin, type AdminRequest } from '@/lib/middleware/adminAuth';
import {
  approveClaim, claimFailure, claimLinkFor, ClaimError, createClaimLink, markMessaged, proposedDetails, publishBlocker,
  publishDetails, publishListing, readDetails, readSubmission, rejectClaim,
} from '@/lib/claimService';
import { publicLink } from '@/lib/discovery';
import { publicMakerWhere } from '@/lib/makers';
import { intakeCategories } from '@/lib/prospectIntake';
import { knownRequestOptions, requestOptionsSchema, whatsAppNumber } from '@/lib/requestOptions';
import { growthReply as reply } from '@/lib/growthAccess';

export const dynamic = 'force-dynamic';
type Context = { params: Promise<{ id: string }> };

export const GET = requireAdmin<{ id: string }>(async (_req: AdminRequest, context: Context) => {
  const { id } = await context.params;
  const listing = await prisma.discoveryProspect.findUnique({
    where: { id },
    include: {
      canonicalSupplier: { select: { id: true, name: true, makerHandle: true } },
      claims: {
        orderBy: { updatedAt: 'desc' },
        include: { user: { select: { firstName: true, lastName: true, email: true, phoneNumber: true, supplier: { select: { id: true, name: true, makerHandle: true } } } } },
      },
    },
  });
  if (!listing) return reply({ error: 'Listing not found.' }, 404);
  const submission = readSubmission(listing.ownerSubmission);
  const pending = listing.claims.find(claim => claim.status === 'pending');
  const supplier = listing.canonicalSupplier;
  const live = supplier ? await prisma.supplier.count({ where: { ...publicMakerWhere, id: supplier.id } }) > 0 : false;
  const { claims, canonicalSupplier, claimLinkId, ...record } = listing;
  void canonicalSupplier; void claimLinkId;
  return reply({
    listing: record,
    link: claimLinkFor(listing),
    submission,
    // What the final check starts from: the pending claimant's details, or what the owner last sent.
    proposed: proposedDetails(listing, pending ? readDetails(pending.details) : submission?.source === 'link' ? submission.details : null),
    claims: claims.map(claim => ({
      id: claim.id, status: claim.status, source: claim.source, evidence: claim.evidence, reviewNotes: claim.reviewNotes,
      createdAt: claim.createdAt, updatedAt: claim.updatedAt, details: readDetails(claim.details), user: claim.user,
    })),
    supplier: supplier ? { ...supplier, live } : null,
    blocker: publishBlocker(listing),
  });
});

const link = (host?: string) => z.string().trim().max(500)
  .refine(value => !value || !!publicLink(value, host), host ? `Enter an https://…${host} link.` : 'Enter a link that starts with https://');
const edit = z.object({
  version: z.string().datetime(),
  name: z.string().trim().min(2, 'Enter the name.').max(120),
  category: z.string().trim().min(2).max(60),
  area: z.string().trim().max(100),
  description: z.string().trim().max(500),
  website: link(), instagram: link('instagram.com'), facebook: link('facebook.com'), tiktok: link('tiktok.com'),
  whatsapp: z.string().trim().max(32).refine(value => !value || !!whatsAppNumber(value), 'Enter a WhatsApp number such as 077 123 4567.'),
  options: requestOptionsSchema,
}).strict();

function guard(req: AdminRequest) {
  if (!validateOrigin(req)) return reply({ error: 'Invalid request origin.' }, 403);
  if (!checkRateLimit('listing-admin:' + req.user!.userId, 120, 60000)) return reply({ error: 'Too many changes.' }, 429);
  return null;
}

export const PATCH = requireAdmin<{ id: string }>(async (req: AdminRequest, context: Context) => {
  const refused = guard(req);
  if (refused) return refused;
  const { id } = await context.params;
  const parsed = edit.safeParse(await (req as NextRequest).json().catch(() => null));
  if (!parsed.success) return reply({ error: parsed.error.issues[0]?.message ?? 'Check the fields.' }, 400);
  const d = parsed.data;
  try {
    await prisma.$transaction(async tx => {
      const current = await tx.discoveryProspect.findFirst({ where: { id, updatedAt: new Date(d.version) }, select: { category: true, needsReview: true, ownerResponse: true } });
      if (!current) throw new ClaimError('Listing changed. Refresh before saving.');
      if (d.category !== current.category && !intakeCategories.some(category => category === d.category)) throw new ClaimError('Choose a category from the list.', 400);
      await tx.discoveryProspect.update({
        where: { id },
        data: {
          name: d.name, category: d.category, area: d.area || null, products: d.description || null,
          website: publicLink(d.website), instagram: publicLink(d.instagram, 'instagram.com'),
          facebook: publicLink(d.facebook, 'facebook.com'), tiktok: publicLink(d.tiktok, 'tiktok.com'),
          whatsapp: whatsAppNumber(d.whatsapp), requestOptions: knownRequestOptions(d.options),
          // Saving an edit answers "Ask for changes". A pending claim still waits for its own decision.
          ...(current.ownerResponse === 'changes' ? { needsReview: false } : {}),
        },
      });
      await tx.auditLog.create({ data: { userId: req.user!.userId, action: 'listing_edited', resourceType: 'discovery_prospect', resourceId: id } });
    });
    return reply({ ok: true });
  } catch (error) {
    return claimFailure(error);
  }
});

const action = z.discriminatedUnion('action', [
  z.object({ action: z.literal('createLink') }),
  z.object({ action: z.literal('markMessaged') }),
  z.object({
    action: z.literal('approve'), claimId: z.string().min(1).max(120), version: z.string().datetime(), details: publishDetails,
    linkSupplierId: z.string().min(1).max(120).optional(), createAnyway: z.boolean().optional(),
  }),
  z.object({ action: z.literal('reject'), claimId: z.string().min(1).max(120), notes: z.string().trim().min(3, 'Say why.').max(1000) }),
  z.object({ action: z.literal('publish'), version: z.string().datetime(), details: publishDetails }),
  z.object({ action: z.literal('remove'), notes: z.string().trim().max(1000).optional() }),
]);

export const POST = requireAdmin<{ id: string }>(async (req: AdminRequest, context: Context) => {
  const refused = guard(req);
  if (refused) return refused;
  const { id } = await context.params;
  const parsed = action.safeParse(await (req as NextRequest).json().catch(() => null));
  if (!parsed.success) return reply({ error: parsed.error.issues[0]?.message ?? 'Check the fields.' }, 400);
  const d = parsed.data;
  const adminId = req.user!.userId;
  try {
    if (d.action === 'createLink') return reply({ ok: true, link: await createClaimLink(id, adminId) });
    if (d.action === 'markMessaged') await markMessaged(id, adminId);
    if (d.action === 'approve' || d.action === 'reject') {
      if (!await prisma.businessClaim.count({ where: { id: d.claimId, prospectId: id } })) return reply({ error: 'Claim not found.' }, 404);
      if (d.action === 'reject') await rejectClaim(d.claimId, adminId, d.notes);
      else return reply({ ok: true, result: await approveClaim({ claimId: d.claimId, adminId, version: d.version, details: d.details, linkSupplierId: d.linkSupplierId, createAnyway: d.createAnyway }) });
    }
    if (d.action === 'publish') await publishListing(id, adminId, d.details, d.version);
    if (d.action === 'remove') {
      await prisma.$transaction(async tx => {
        await tx.discoveryProspect.update({
          where: { id },
          data: {
            reviewStatus: 'rejected', permissionStatus: 'denied', reviewedAt: new Date(), ownerResponse: 'declined', consentedAt: null, needsReview: false,
            reviewNotes: d.notes || 'Removed because the business asked not to be listed.',
          },
        });
        await tx.businessClaim.updateMany({ where: { prospectId: id, status: 'pending' }, data: { status: 'rejected', reviewNotes: 'Listing removed.' } });
        await tx.auditLog.create({ data: { userId: adminId, action: 'listing_removed', resourceType: 'discovery_prospect', resourceId: id } });
      });
    }
    return reply({ ok: true });
  } catch (error) {
    return claimFailure(error);
  }
});
