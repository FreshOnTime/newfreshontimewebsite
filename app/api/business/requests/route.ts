import { z } from 'zod';
import prisma from '@/lib/prisma';
import { requireAuth } from '@/lib/auth';
import { checkRateLimit, validateOrigin } from '@/lib/middleware/adminAuth';
import { newRequestCount, requestStatuses, setRequestStatus, supplierRequests } from '@/lib/customerRequests';
import { growthReply as reply } from '@/lib/growthAccess';
import { maxNoticeHours, requestOptionsSchema, suggestedOptionsForType } from '@/lib/requestOptions';
import { publicPhone } from '@/lib/makerContacts';
import { sellsProducts } from '@/lib/offeringModel';
import { profileChecklist } from '@/lib/profileChecklist';
import { publicMakerWhere } from '@/lib/makers';

export const dynamic = 'force-dynamic';

async function ownBusiness(userId: string, role: string) {
  if (role !== 'supplier') return null;
  const row = await prisma.user.findUnique({ where: { id: userId }, select: { supplier: true } });
  return row?.supplier?.status === 'active' && row.supplier.applicationStatus === 'approved' ? row.supplier : null;
}
const approval = () => reply({ error: 'This page is for approved businesses.' }, 403);

export const GET = requireAuth(async req => {
  try {
    const countOnly = new URL(req.url).searchParams.get('count') === '1';
    const supplier = await ownBusiness(req.user!.userId, req.user!.role);
    // The menu asks on every page, including for applications still under review. That is zero, not an error.
    if (!supplier) return countOnly ? reply({ newCount: 0 }) : approval();
    const newCount = await newRequestCount(supplier.id);
    if (countOnly) return reply({ newCount });
    const [requests, items, claimed, live] = await Promise.all([
      supplierRequests(supplier.id),
      prisma.makerItem.findMany({ where: { supplierId: supplier.id, published: true, moderationBlocked: false }, select: { price: true } }),
      prisma.discoveryProspect.count({ where: { canonicalSupplierId: supplier.id, claims: { some: { status: 'verified' } } } }),
      prisma.supplier.count({ where: { ...publicMakerWhere, id: supplier.id } }),
    ]);
    return reply({
      newCount, requests,
      business: {
        name: supplier.name, handle: supplier.makerHandle, whatsapp: publicPhone(supplier.makerWhatsApp) ?? null,
        live: live > 0, claimed: claimed > 0, sellsProducts: sellsProducts(supplier),
        options: supplier.requestOptions, suggested: suggestedOptionsForType(supplier.businessType), noticeHours: supplier.requestNoticeHours,
      },
      checklist: profileChecklist(supplier, items),
    });
  } catch {
    return reply({ error: 'Requests are temporarily unavailable.' }, 503);
  }
});

const change = z.object({ id: z.string().min(1).max(120), status: z.enum(requestStatuses) }).strict();
const settings = z.object({ options: requestOptionsSchema, noticeHours: z.number().int().min(0).max(maxNoticeHours) }).strict();

async function guarded(req: Request, userId: string) {
  if (!validateOrigin(req as Parameters<typeof validateOrigin>[0])) return reply({ error: 'Invalid request origin.' }, 403);
  if (!checkRateLimit('business-requests:' + userId, 60, 60000)) return reply({ error: 'Too many changes.' }, 429);
  return null;
}

/** The owner changes the status of one WhatsApp request. Quotes keep their own steps. */
export const PATCH = requireAuth(async req => {
  const refused = await guarded(req, req.user!.userId);
  if (refused) return refused;
  const parsed = change.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return reply({ error: 'Choose a status.' }, 400);
  try {
    const supplier = await ownBusiness(req.user!.userId, req.user!.role);
    if (!supplier) return approval();
    return await setRequestStatus(supplier.id, parsed.data.id, parsed.data.status) ? reply({ ok: true }) : reply({ error: 'Request not found.' }, 404);
  } catch {
    return reply({ error: 'Unable to save. Please try again.' }, 503);
  }
});

/** Which buttons the business shows, and how much notice it needs. */
export const PUT = requireAuth(async req => {
  const refused = await guarded(req, req.user!.userId);
  if (refused) return refused;
  const parsed = settings.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return reply({ error: 'Notice must be between 0 and 720 hours.' }, 400);
  try {
    const supplier = await ownBusiness(req.user!.userId, req.user!.role);
    if (!supplier) return approval();
    await prisma.supplier.update({ where: { id: supplier.id }, data: { requestOptions: parsed.data.options, requestNoticeHours: parsed.data.noticeHours } });
    return reply({ ok: true });
  } catch {
    return reply({ error: 'Unable to save. Please try again.' }, 503);
  }
});
