/** Real, public listings to recommend. "Nearby" is never claimed: listings share a category or a town name. */
import type { Prisma } from '@prisma/client';
import prisma from '@/lib/prisma';
import { directoryProspectWhere, listingProspectSelect } from '@/lib/discovery';
import { listingSupplierSelect } from '@/lib/directoryListings';
import { publicMakerWhere } from '@/lib/makers';
import { prospectListing, supplierListing, type ListingView } from '@/lib/listingView';

type Where = { suppliers: Prisma.SupplierWhereInput; prospects: Prisma.DiscoveryProspectWhereInput };
type Options = { take: number; newest?: boolean; exclude?: ReadonlySet<string> };

/** Owner-managed pages first, then independent listings, never repeating an excluded ID. */
export async function pickListings({ suppliers, prospects }: Where, { take, newest, exclude }: Options): Promise<ListingView[]> {
  const skip = exclude?.size ? [...exclude] : undefined;
  const orderBy = newest ? [{ createdAt: 'desc' as const }, { id: 'asc' as const }] : [{ name: 'asc' as const }, { id: 'asc' as const }];
  const [owned, independent] = await Promise.all([
    prisma.supplier.findMany({ where: { AND: [publicMakerWhere, suppliers, ...(skip ? [{ id: { notIn: skip } }] : [])] }, select: listingSupplierSelect, orderBy, take }),
    prisma.discoveryProspect.findMany({ where: { AND: [directoryProspectWhere, prospects, ...(skip ? [{ id: { notIn: skip } }] : [])] }, select: listingProspectSelect, orderBy, take }),
  ]);
  const rows = [
    ...owned.flatMap(row => { const view = supplierListing(row); return view ? [{ view, at: row.createdAt }] : []; }),
    ...independent.map(row => ({ view: prospectListing(row), at: row.createdAt })),
  ];
  if (newest) rows.sort((a, b) => (b.at?.getTime() ?? 0) - (a.at?.getTime() ?? 0));
  return rows.slice(0, take).map(row => row.view);
}

export const recentListings = (take: number, exclude?: ReadonlySet<string>) =>
  pickListings({ suppliers: {}, prospects: {} }, { take, newest: true, exclude });

/** A town specific enough to recommend within: map imports only say "Western Province". */
export const specificTown = (area: string | null | undefined) => area && !/^(western province|sri lanka)$/i.test(area.trim()) ? area.trim() : null;

/**
 * Two honest groups: businesses in the same category, then others in the same town.
 * `category` describes the same kind of business in both tables.
 */
export async function relatedListings({ id, category, area }: { id: string; category: Where; area: string | null }) {
  const exclude = new Set([id]);
  const similar = await pickListings(category, { take: 4, exclude });
  similar.forEach(listing => exclude.add(listing.id));
  const town = specificTown(area);
  const inTown = town ? await pickListings({
    suppliers: { makerTown: { equals: town, mode: 'insensitive' } },
    prospects: { area: { equals: town, mode: 'insensitive' } },
  }, { take: 4, exclude }) : [];
  return { similar, inTown, town };
}
