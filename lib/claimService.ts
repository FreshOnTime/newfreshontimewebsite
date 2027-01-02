import { deliverAfterCommit, queueBusinessMail, queueOwnerVerification } from '@/lib/services/businessDelivery';
import { randomUUID } from 'node:crypto';
import { Prisma, type DiscoveryProspect } from '@prisma/client';
import { z } from 'zod';
import prisma from '@/lib/prisma';
import { publicProspectWhere } from '@/lib/discovery';
import { officialHttps } from '@/lib/businessTypes';
import { publicMakerWhere } from '@/lib/makers';
import { suggestHandle } from '@/lib/businessPreview';
import { sameBusiness } from '@/lib/listingMatch';
import { claimInviteMessage } from '@/lib/enquiry';
import { absoluteUrl } from '@/lib/config/site';
import { claimToken, newClaimLinkId } from '@/lib/claimLink';
import {
  businessTypeForCategory, coffeeShopCategories, knownRequestOptions, requestOptionsSchema, roasterCategory, whatsAppNumber, type RequestOption,
} from '@/lib/requestOptions';

/** A problem the person can act on. `status` is the HTTP status. */
export class ClaimError extends Error {
  constructor(message: string, public status = 409, public extra: Record<string, unknown> = {}) { super(message); }
}

/** Turns a failure into a response without leaking database errors. */
export function claimFailure(error: unknown) {
  const headers = { 'Cache-Control': 'private, no-store' };
  if (error instanceof ClaimError) return Response.json({ error: error.message, ...error.extra }, { status: error.status, headers });
  if (error instanceof Prisma.PrismaClientKnownRequestError && ['P2002', 'P2034'].includes(error.code)) {
    return Response.json({ error: 'Something else changed at the same time. Refresh and try again.' }, { status: 409, headers });
  }
  console.error('Claim flow failed', error);
  return Response.json({ error: 'Unable to save. Please try again.' }, { status: 503, headers });
}

const whatsapp = z.string().max(32).transform((value, ctx) => {
  const number = whatsAppNumber(value);
  if (!number) { ctx.addIssue({ code: 'custom', message: 'Enter a WhatsApp number such as 077 123 4567.' }); return z.NEVER; }
  return number;
});
export const listingDetails = z.object({
  name: z.string().trim().min(2, 'Enter the business name.').max(120),
  area: z.string().trim().min(2, 'Enter the town or area.').max(100),
  description: z.string().trim().max(500),
  whatsapp,
  options: requestOptionsSchema,
});
export type ListingDetails = z.infer<typeof listingDetails>;
const connection = z.string().trim().max(1000).optional();
const contact = z.string().max(32).optional().transform(value => value ? whatsAppNumber(value) ?? undefined : undefined);
export const ownerAction = z.discriminatedUnion('action', [
  listingDetails.extend({ action: z.literal('claim'), connection }),
  listingDetails.extend({ action: z.literal('publish'), connection }),
  z.object({ action: z.literal('changes'), note: z.string().trim().min(3, 'Tell us what to change.').max(2000), connection, contact }),
  z.object({ action: z.literal('decline'), connection, contact }),
]);
export type OwnerAction = z.infer<typeof ownerAction>;

export type OwnerSubmission = {
  action: OwnerAction['action']; source: 'link' | 'public'; at: string;
  details?: ListingDetails; note?: string; connection?: string; contact?: string;
};
export function readSubmission(value: Prisma.JsonValue | null | undefined): OwnerSubmission | null {
  return value && typeof value === 'object' && !Array.isArray(value) && typeof value.action === 'string'
    ? value as unknown as OwnerSubmission : null;
}
export function readDetails(value: Prisma.JsonValue | null | undefined): ListingDetails | null {
  const parsed = listingDetails.safeParse(value);
  return parsed.success ? parsed.data : null;
}

/** The values an admin starts from: the listing, with anything the owner sent on top. */
export function proposedDetails(listing: Pick<DiscoveryProspect, 'name' | 'area' | 'products' | 'whatsapp' | 'requestOptions'>, details?: ListingDetails | null) {
  return {
    name: details?.name ?? listing.name,
    area: details?.area ?? listing.area ?? '',
    description: details?.description ?? listing.products ?? '',
    whatsapp: details?.whatsapp ?? listing.whatsapp ?? '',
    options: details?.options ?? knownRequestOptions(listing.requestOptions),
  };
}

const serializable = { isolationLevel: Prisma.TransactionIsolationLevel.Serializable, timeout: 20000 };

async function audit(tx: Prisma.TransactionClient, userId: string, action: string, resourceId: string, after?: Prisma.InputJsonValue) {
  await tx.auditLog.create({ data: { userId, action, resourceType: 'discovery_prospect', resourceId, ...(after ? { after } : {}) } });
}

// ----------------------------------------------------------------------------
// Admin: claim links
// ----------------------------------------------------------------------------

export function claimLinkFor(listing: { name: string; claimLinkId: string | null }) {
  if (!listing.claimLinkId) return null;
  const url = absoluteUrl('/claim/' + claimToken(listing.claimLinkId));
  return { url, message: claimInviteMessage(listing.name, url) };
}

/** A new link replaces the previous one, which stops working. */
export async function createClaimLink(prospectId: string, adminId: string) {
  return prisma.$transaction(async tx => {
    const listing = await tx.discoveryProspect.findUnique({ where: { id: prospectId }, select: { canonicalSupplierId: true } });
    if (!listing) throw new ClaimError('Listing not found.', 404);
    if (listing.canonicalSupplierId) throw new ClaimError('This listing already has a business page, so it cannot be claimed again.');
    const updated = await tx.discoveryProspect.update({ where: { id: prospectId }, data: { claimLinkId: newClaimLinkId(), claimLinkExpiresAt: null } });
    await audit(tx, adminId, 'claim_link_created', prospectId);
    return claimLinkFor(updated)!;
  }, serializable);
}

export async function markMessaged(prospectId: string, adminId: string) {
  return prisma.$transaction(async tx => {
    const changed = await tx.discoveryProspect.updateMany({ where: { id: prospectId, claimLinkId: { not: null } }, data: { messagedAt: new Date() } });
    if (!changed.count) throw new ClaimError('Create a claim link before marking the business as messaged.');
    await audit(tx, adminId, 'claim_link_messaged', prospectId);
  }, serializable);
}

// ----------------------------------------------------------------------------
// Owner: what the buttons on the claim page do
// ----------------------------------------------------------------------------

async function notifyAdmins(prospectId: string, title: string, message: string) {
  try {
    const admins = await prisma.user.findMany({
      where: { isBanned: false, OR: [{ role: 'admin' }, { secondaryRoles: { has: 'admin' } }] }, select: { id: true },
    });
    if (!admins.length) return;
    await prisma.notification.createMany({
      data: admins.map(admin => ({ id: randomUUID(), title, message, type: 'info' as const, targetUserId: admin.id, link: '/admin/discovery-prospects/' + prospectId })),
    });
  } catch (error) {
    console.error('Claim notification failed', error);
  }
}

const responseTitles = { claim: 'New page claim', publish: 'Publish request', changes: 'Changes requested', decline: 'Business asked not to be listed' };

/**
 * Records one button press. Nothing the visitor sends is applied to the listing here, except
 * "Don't list us" through a private link, which hides it at once. An admin applies the rest.
 */
export async function submitOwnerResponse({ prospectId, input, source, linkId, userId }: {
  prospectId: string; input: OwnerAction; source: 'link' | 'public'; linkId?: string; userId?: string;
}) {
  const listingName = await prisma.$transaction(async tx => {
    const listing = await tx.discoveryProspect.findFirst({ where: source === 'public' ? { ...publicProspectWhere, id: prospectId } : { id: prospectId } });
    if (!listing) throw new ClaimError('This listing is not available.', 404);
    if (source === 'link' && (!linkId || listing.claimLinkId !== linkId)) {
      throw new ClaimError('This link has been replaced. Ask us for a new one.', 410);
    }
    if (listing.canonicalSupplierId) throw new ClaimError('This page has already been claimed. Contact FreshPick if that was not you.');
    const now = new Date();
    const previous = readSubmission(listing.ownerSubmission);
    const details = input.action === 'claim' || input.action === 'publish'
      ? { name: input.name, area: input.area, description: input.description, whatsapp: input.whatsapp, options: input.options }
      : undefined;
    const submission: OwnerSubmission = {
      action: input.action, source, at: now.toISOString(),
      // A later "Ask for changes" must not lose the details sent with "Publish it for now".
      details: details ?? previous?.details,
      note: input.action === 'changes' ? input.note : previous?.note,
      connection: input.connection ?? previous?.connection,
      contact: 'contact' in input ? input.contact ?? previous?.contact : previous?.contact,
    };
    const data: Prisma.DiscoveryProspectUpdateInput = { respondedAt: now, needsReview: true, ownerSubmission: submission as unknown as Prisma.InputJsonValue };

    if (input.action === 'claim') {
      if (!userId) throw new ClaimError('Sign in to claim this page.', 401);
      if (await tx.businessClaim.findFirst({ where: { prospectId, status: 'verified' }, select: { id: true } })) {
        throw new ClaimError('This page has already been claimed. Contact FreshPick if that was not you.');
      }
      const claim = {
        evidence: input.connection || 'Used the private claim link sent to the business.', source,
        details: details as unknown as Prisma.InputJsonValue, status: 'pending', reviewNotes: '',
      };
      await tx.businessClaim.upsert({ where: { userId_prospectId: { userId, prospectId } }, create: { userId, prospectId, ...claim }, update: claim });
    }

    if (source === 'public') {
      // Anyone can use the public button, so it can ask for changes or removal but never change visibility.
      data.ownerResponse = input.action === 'decline' ? 'changes' : input.action;
    } else {
      data.ownerResponse = input.action === 'decline' ? 'declined' : input.action;
      if (input.action === 'claim' || input.action === 'publish') {
        data.consentedAt = now;
        if (listing.ownerResponse === 'declined') { data.reviewStatus = 'pending'; data.permissionStatus = 'not_assessed'; }
      }
      if (input.action === 'decline') {
        Object.assign(data, { consentedAt: null, needsReview: false, reviewStatus: 'rejected', permissionStatus: 'denied', reviewedAt: now, reviewNotes: 'The business asked not to be listed (claim link).' });
        await tx.businessClaim.updateMany({ where: { prospectId, status: 'pending' }, data: { status: 'rejected', reviewNotes: 'The business asked not to be listed.' } });
      }
    }
    await tx.discoveryProspect.update({ where: { id: prospectId }, data });
    return listing.name;
  }, serializable);
  await notifyAdmins(prospectId, responseTitles[input.action], `${listingName}: ${responseTitles[input.action].toLowerCase()}.`);
}

// ----------------------------------------------------------------------------
// Admin: approve a claim, or publish a listing
// ----------------------------------------------------------------------------

function linkFields(listing: Pick<DiscoveryProspect, 'website' | 'instagram' | 'facebook' | 'tiktok'>) {
  return {
    businessWebsite: officialHttps(listing.website) ?? null,
    businessInstagram: officialHttps(listing.instagram, 'instagram.com') ?? null,
    businessFacebook: officialHttps(listing.facebook, 'facebook.com') ?? null,
    businessTikTok: officialHttps(listing.tiktok, 'tiktok.com') ?? null,
  };
}

async function freeHandle(tx: Prisma.TransactionClient, name: string, area: string) {
  const base = suggestHandle(name) || suggestHandle(`business ${area}`) || 'business';
  for (const candidate of [base, suggestHandle(`${name} ${area}`), ...[2, 3, 4, 5].map(n => `${base.slice(0, 47)}-${n}`)]) {
    if (candidate && !await tx.supplier.findUnique({ where: { makerHandle: candidate }, select: { id: true } })) return candidate;
  }
  return `${base.slice(0, 41)}-${randomUUID().slice(0, 8)}`;
}

export type ApproveOptions = {
  claimId: string; adminId: string; version?: string;
  /** What to publish. Defaults to the claimant's details on top of the listing. */
  details?: ListingDetails;
  /** Link to this existing business page instead of creating one. */
  linkSupplierId?: string;
  /** Create a page even though one with the same name or number exists. */
  createAnyway?: boolean;
};

/**
 * One step: creates the business page from the listing (or links the owner's existing page), links it to
 * the claimant, publishes it, and points the old /places page at it. Existing details are never overwritten.
 */
export async function approveClaim({ claimId, adminId, version, details, linkSupplierId, createAnyway }: ApproveOptions, db?: Prisma.TransactionClient, deferredMail?: string[]) {
  const mailIds = deferredMail ?? [];
  const run = async (tx: Prisma.TransactionClient) => {
    const claim = await tx.businessClaim.findFirst({
      where: { id: claimId, status: 'pending', ...(version ? { updatedAt: new Date(version) } : {}) },
      include: { prospect: true, user: { select: { id: true, firstName: true, lastName: true, email: true, isEmailVerified: true, supabaseAuthId: true, phoneNumber: true, role: true, supplierId: true, isBanned: true } } },
    });
    if (!claim) throw new ClaimError('This claim changed or was already reviewed. Refresh and check it again.');
    const { prospect: listing, user } = claim;
    if (listing.ownerResponse === 'declined') throw new ClaimError('The business asked not to be listed.');
    if (listing.canonicalSupplierId) throw new ClaimError('This listing already has a business page.');
    if (user.isBanned) throw new ClaimError('This account is blocked.');
    if (user.role !== 'customer' && user.role !== 'supplier') throw new ClaimError('Staff and admin accounts cannot own a business page. Ask the owner to use their own account.');
    if (await tx.businessClaim.findFirst({ where: { prospectId: listing.id, status: 'verified' }, select: { id: true } })) throw new ClaimError('Another claim for this listing is already approved.');

    const claimed = readDetails(claim.details);
    const final = details ?? proposedDetails(listing, claimed) as { name: string; area: string; description: string; whatsapp: string; options: RequestOption[] };
    const number = whatsAppNumber(final.whatsapp);
    const links = linkFields(listing);

    const existingId = user.supplierId ?? linkSupplierId;
    let supplier: { id: string; makerHandle: string | null };
    if (existingId) {
      const existing = await tx.supplier.findUnique({ where: { id: existingId }, select: { id: true, makerHandle: true, makerWhatsApp: true, requestOptions: true } });
      if (!existing) throw new ClaimError('That business page no longer exists.');
      // Only empty fields are filled in. The owner's own details stay as they are.
      const blanks = {
        ...(!existing.makerWhatsApp && number ? { makerWhatsApp: number } : {}),
        ...(!existing.requestOptions.length && final.options.length ? { requestOptions: final.options } : {}),
      };
      if (Object.keys(blanks).length) await tx.supplier.update({ where: { id: existing.id }, data: blanks });
      supplier = existing;
    } else {
      if (!createAnyway) {
        const suppliers = await tx.supplier.findMany({ select: { id: true, name: true, makerTown: true, city: true, makerWhatsApp: true } });
        const duplicate = suppliers.find(row => (number && row.makerWhatsApp === number) || sameBusiness({ name: final.name, area: final.area }, { name: row.name, area: row.makerTown || row.city }));
        if (duplicate) throw new ClaimError(`A business page for “${duplicate.name}” already uses this name or number. Link to it, or create a separate page.`, 409, { existing: { id: duplicate.id, name: duplicate.name } });
      }
      if (!number && !Object.values(links).some(Boolean)) throw new ClaimError('Add a WhatsApp number or a link before publishing the page.', 400);
      const emailTaken = user.email ? await tx.supplier.findFirst({ where: { email: { equals: user.email, mode: 'insensitive' } }, select: { id: true } }) : null;
      const roaster = listing.category === roasterCategory;
      supplier = await tx.supplier.create({
        data: {
          name: final.name, contactName: [user.firstName, user.lastName].filter(Boolean).join(' ') || 'Business owner',
          email: emailTaken ? null : user.email, phone: number ?? user.phoneNumber ?? '',
          city: final.area, country: 'Sri Lanka', makerTown: final.area, makerBio: final.description || null,
          businessType: businessTypeForCategory(listing.category),
          businessSpecialties: roaster || coffeeShopCategories.includes(listing.category) ? ['tea-coffee'] : [],
          businessOfferingLabels: roaster ? ['Coffee roaster'] : [],
          ...links,
          makerHandle: await freeHandle(tx, final.name, final.area), makerPublished: true, makerWhatsApp: number,
          makerFulfilment: 'Direct enquiry', requestOptions: final.options,
          status: 'active', applicationStatus: 'approved', reviewedAt: new Date(), paymentTerms: 'net_30',
        },
        select: { id: true, makerHandle: true },
      });
    }

    await tx.user.update({ where: { id: user.id }, data: { supplierId: user.supplierId ?? supplier.id, ...(user.role === 'customer' ? { role: 'supplier' } : {}) } });
    await tx.discoveryProspect.update({
      where: { id: listing.id },
      data: {
        canonicalSupplierId: supplier.id, name: final.name, area: final.area, products: final.description || null, needsReview: false,
        whatsapp: number, requestOptions: final.options,
        reviewStatus: 'approved', permissionStatus: 'cleared', reviewedAt: new Date(), consentedAt: listing.consentedAt ?? new Date(),
        reviewNotes: `Claim approved${existingId ? ' and linked to an existing business page' : ''}.`,
      },
    });
    await tx.businessClaim.update({ where: { id: claim.id }, data: { status: 'verified' } });
    // Requests sent from the listing page move to the owner's dashboard.
    await tx.customerRequest.updateMany({ where: { prospectId: listing.id, supplierId: null }, data: { supplierId: supplier.id } });

    const live = !!await tx.supplier.findFirst({ where: { ...publicMakerWhere, id: supplier.id }, select: { id: true } });
    await tx.notification.create({
      data: {
        id: randomUUID(), targetUserId: user.id, type: 'success', link: '/dashboard',
        title: live ? 'Your page is live' : 'Your claim was approved',
        message: live ? `${final.name} is now on FreshPick. Add a photo, products and prices to finish your page.` : `${final.name} is linked to your business. It appears once your page is public.`,
      },
    });
    if (user.email && !user.isEmailVerified && !user.isBanned && !user.supabaseAuthId) {
      mailIds.push(await queueOwnerVerification(tx, user.id, user.email));
    }
    if (user.email && user.isEmailVerified && !user.isBanned) {
      const profile = await tx.supplier.findUnique({ where: { id: supplier.id },
        select: { name: true, city: true, makerTown: true, makerPublished: true, reviewVersion: true, applicationStatus: true } });
      if (profile?.applicationStatus === 'approved') {
        const key = 'business-review:' + supplier.id + ':' + profile.reviewVersion + ':' + user.id;
        mailIds.push(await queueBusinessMail(tx, user.email, key, 'approved', profile));
      }
    }
    await audit(tx, adminId, 'claim_approved', listing.id, { claimId, supplierId: supplier.id, linkedExisting: !!existingId });
    return { supplierId: supplier.id, handle: supplier.makerHandle, linkedExisting: !!existingId, live };
  };
  if (db) return run(db);
  const result = await prisma.$transaction(run, serializable);
  deliverAfterCommit(mailIds);
  return result;
}

export async function rejectClaim(claimId: string, adminId: string, notes: string) {
  await prisma.$transaction(async tx => {
    const claim = await tx.businessClaim.findFirst({ where: { id: claimId, status: 'pending' }, select: { prospectId: true } });
    if (!claim) throw new ClaimError('This claim was already reviewed.');
    await tx.businessClaim.update({ where: { id: claimId }, data: { status: 'rejected', reviewNotes: notes } });
    if (!await tx.businessClaim.count({ where: { prospectId: claim.prospectId, status: 'pending' } })) {
      await tx.discoveryProspect.update({ where: { id: claim.prospectId }, data: { needsReview: false } });
    }
    await audit(tx, adminId, 'claim_rejected', claim.prospectId, { claimId, notes });
  }, serializable);
}

/** Admin approval can publish an independent listing. A business opt-out always wins. */
export function publishBlocker(listing: { labels?: string[]; consentedAt?: Date | null; ownerResponse?: string | null; reviewStatus?: string }) {
  if (listing.ownerResponse === 'declined') return 'The business asked not to be listed.';
  return null;
}

/** As listingDetails, but a listing without a WhatsApp number can still be published with its links. */
export const publishDetails = listingDetails.extend({ whatsapp: z.union([z.literal(''), whatsapp]) });

/** The final check for "Publish it for now", also used to apply later corrections. */
export async function publishListing(prospectId: string, adminId: string, details: z.infer<typeof publishDetails>, version: string) {
  await prisma.$transaction(async tx => {
    const listing = await tx.discoveryProspect.findFirst({ where: { id: prospectId, updatedAt: new Date(version) } });
    if (!listing) throw new ClaimError('Listing changed. Refresh before publishing.');
    const blocker = publishBlocker(listing);
    if (blocker) throw new ClaimError(blocker);
    await tx.discoveryProspect.update({
      where: { id: prospectId },
      data: {
        name: details.name, area: details.area, products: details.description || null,
        whatsapp: details.whatsapp || null, requestOptions: details.options, needsReview: false,
        reviewStatus: 'approved', permissionStatus: 'cleared', reviewedAt: new Date(),
        reviewNotes: listing.consentedAt ? 'Owner agreed through the claim page. Final check done.' : 'Approved as an independent listing. No owner consent recorded.',
      },
    });
    await audit(tx, adminId, 'listing_published', prospectId);
  }, serializable);
}
