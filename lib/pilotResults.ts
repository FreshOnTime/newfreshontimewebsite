// The outreach pilot: how far each business has got, and what customers did on its page.
import prisma from '@/lib/prisma';
import { publicMakerWhere } from '@/lib/makers';
import { profileChecklist } from '@/lib/profileChecklist';
import { pilotLabel } from '@/lib/pilotSeed';

export const stageLabels = {
  declined: 'Asked not to be listed',
  complete: 'Profile complete',
  claimed: 'Claimed',
  claim_waiting: 'Claim waiting for you',
  publish_waiting: 'Waiting for your check',
  live: 'Live, not claimed',
  changes: 'Asked for changes',
  messaged: 'Messaged',
  link_ready: 'Link ready to send',
  not_messaged: 'Not messaged',
} as const;
export type Stage = keyof typeof stageLabels;

export type PilotState = {
  ownerResponse: string | null; respondedViaLink: boolean; messaged: boolean; hasLink: boolean;
  live: boolean; claimed: boolean; claimPending: boolean; profileComplete: boolean; consented: boolean;
};

export function pilotStage(s: PilotState): Stage {
  if (s.ownerResponse === 'declined') return 'declined';
  if (s.claimed) return s.profileComplete ? 'complete' : 'claimed';
  if (s.claimPending) return 'claim_waiting';
  if (s.live) return 'live';
  if (s.ownerResponse === 'changes') return 'changes';
  if (s.consented) return 'publish_waiting';
  if (s.messaged) return 'messaged';
  return s.hasLink ? 'link_ready' : 'not_messaged';
}

const share = (count: number, of: number) => of ? Math.round(1000 * count / of) / 10 : null;

/**
 * Funnel steps count messaged businesses only, so a step never exceeds the one before it.
 * A reply through a private link proves the link arrived, even if "Mark as messaged" was skipped.
 */
export function pilotFunnel(rows: readonly (PilotState & { replied: boolean })[]) {
  const messaged = rows.filter(row => row.messaged || row.respondedViaLink);
  const steps = {
    replied: messaged.filter(row => row.replied).length,
    approved: messaged.filter(row => row.live || row.claimed).length,
    claimed: messaged.filter(row => row.claimed).length,
    complete: messaged.filter(row => row.claimed && row.profileComplete).length,
  };
  return {
    total: rows.length,
    messaged: { count: messaged.length, percent: share(messaged.length, rows.length) },
    replied: { count: steps.replied, percent: share(steps.replied, messaged.length) },
    approved: { count: steps.approved, percent: share(steps.approved, messaged.length) },
    claimed: { count: steps.claimed, percent: share(steps.claimed, messaged.length) },
    complete: { count: steps.complete, percent: share(steps.complete, messaged.length) },
    // Found the page themselves through the public "Claim this business" button.
    unprompted: rows.filter(row => row.replied && !row.messaged && !row.respondedViaLink).length,
  };
}

type Activity = { views: number; clicks: number; orders: number; bookings: number; questions: number; confirmed: number };
const noActivity = (): Activity => ({ views: 0, clicks: 0, orders: 0, bookings: 0, questions: 0, confirmed: 0 });

export async function pilotResults() {
  const listings = await prisma.discoveryProspect.findMany({
    where: { labels: { has: pilotLabel } }, orderBy: [{ name: 'asc' }, { id: 'asc' }],
    include: {
      claims: { select: { status: true } },
      canonicalSupplier: {
        include: { makerItems: { where: { published: true, moderationBlocked: false }, select: { price: true } } },
      },
    },
  });
  const supplierIds = [...new Set(listings.flatMap(row => row.canonicalSupplierId ? [row.canonicalSupplierId] : []))];
  const listingIds = listings.map(row => row.id);
  // Activity before the pilot began, on a page that already existed, is not a pilot result.
  const since = listings.reduce((first, row) => row.createdAt < first ? row.createdAt : first, new Date());
  const target = { createdAt: { gte: since }, OR: [{ prospectId: { in: listingIds } }, { supplierId: { in: supplierIds } }] };
  const [publicSuppliers, events, requests] = await Promise.all([
    prisma.supplier.findMany({ where: { ...publicMakerWhere, id: { in: supplierIds } }, select: { id: true } }),
    prisma.discoveryEvent.groupBy({ by: ['prospectId', 'supplierId', 'kind'], where: target, _count: { _all: true } }),
    prisma.customerRequest.groupBy({ by: ['prospectId', 'supplierId', 'type', 'status'], where: target, _count: { _all: true, confirmedAt: true } }),
  ]);
  const publicIds = new Set(publicSuppliers.map(row => row.id));
  const totals = noActivity();
  const perRow = new Map(listings.map(row => [row.id, noActivity()]));
  function add(prospectId: string | null, supplierId: string | null, change: (activity: Activity) => void) {
    change(totals);
    for (const row of listings) {
      if (row.id === prospectId || supplierId && row.canonicalSupplierId === supplierId) change(perRow.get(row.id)!);
    }
  }
  for (const event of events) add(event.prospectId, event.supplierId, activity => {
    if (event.kind === 'contact_click') activity.clicks += event._count._all; else activity.views += event._count._all;
  });
  for (const request of requests) add(request.prospectId, request.supplierId, activity => {
    activity[request.type === 'order' ? 'orders' : request.type === 'booking' ? 'bookings' : 'questions'] += request._count._all;
    activity.confirmed += request._count.confirmedAt;
  });

  const rows = listings.map(listing => {
    const supplier = listing.canonicalSupplier;
    const supplierLive = !!supplier && publicIds.has(supplier.id);
    const submission = listing.ownerSubmission as { source?: string } | null;
    const claimed = !!supplier && listing.claims.some(claim => claim.status === 'verified');
    const state: PilotState = {
      ownerResponse: listing.ownerResponse,
      respondedViaLink: !!listing.respondedAt && submission?.source === 'link',
      messaged: !!listing.messagedAt, hasLink: !!listing.claimLinkId,
      live: supplier ? supplierLive : listing.reviewStatus === 'approved',
      claimed, claimPending: listing.claims.some(claim => claim.status === 'pending'),
      profileComplete: !!supplier && profileChecklist(supplier, supplier.makerItems).complete,
      consented: !!listing.consentedAt,
    };
    const stage = pilotStage(state);
    return {
      ...state, replied: !!listing.respondedAt, id: listing.id, name: listing.name, area: listing.area, category: listing.category,
      needsLink: ![listing.website, listing.instagram, listing.facebook, listing.tiktok].some(Boolean),
      stage, stageLabel: stageLabels[stage], activity: perRow.get(listing.id)!,
    };
  });
  return { funnel: pilotFunnel(rows), totals, rows };
}
