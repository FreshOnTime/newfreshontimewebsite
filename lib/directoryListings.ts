/**
 * One paginated list of businesses across owner-managed pages and independent listings,
 * so result counts and pages describe what is actually on screen.
 */
import type { Prisma } from '@prisma/client';
import prisma from '@/lib/prisma';
import { listingProspectSelect } from '@/lib/discovery';
import { prospectListing, supplierListing, type ListingView } from '@/lib/listingView';
import type { DirectorySort } from '@/lib/directorySort';

export const listingPageSize = 24;

export const listingSupplierSelect = {
  id: true, name: true, makerTown: true, makerHandle: true, makerBio: true, businessType: true,
  businessSpecialties: true, businessOfferingLabels: true, businessLogo: true, businessCover: true,
  publicMapLatitude: true, publicMapLongitude: true, makerWhatsApp: true, requestOptions: true, createdAt: true,
} satisfies Prisma.SupplierSelect;

type Query = {
  /** Null leaves that kind of listing out of this view. */
  suppliers: Prisma.SupplierWhereInput | null;
  prospects: Prisma.DiscoveryProspectWhereInput | null;
  sort?: DirectorySort;
  page: number;
};

export async function findDirectoryListings({ suppliers, prospects, sort, page }: Query) {
  const offset = (page - 1) * listingPageSize;
  // "Recommended" keeps owner-managed pages first. Name and date orders interleave both kinds.
  const merged = sort === 'name' || sort === 'newest';
  const orderBy = sort === 'newest' ? [{ createdAt: 'desc' as const }, { id: 'asc' as const }] : [{ name: 'asc' as const }, { id: 'asc' as const }];
  const [supplierCount, prospectCount] = await Promise.allSettled([
    suppliers ? prisma.supplier.count({ where: suppliers }) : Promise.resolve(0),
    prospects ? prisma.discoveryProspect.count({ where: prospects }) : Promise.resolve(0),
  ]);
  const supplierTotal = supplierCount.status === 'fulfilled' ? supplierCount.value : 0;
  const total = supplierCount.status === 'fulfilled' && prospectCount.status === 'fulfilled' ? supplierTotal + prospectCount.value : undefined;
  const beyond = total !== undefined && offset >= total;
  // Merged orders need everything up to the end of the page from both tables.
  const supplierTake = merged ? offset + listingPageSize : Math.max(0, Math.min(listingPageSize, supplierTotal - offset));
  const prospectTake = merged ? offset + listingPageSize : listingPageSize - (supplierCount.status === 'fulfilled' ? supplierTake : 0);
  const [owned, independent] = await Promise.allSettled([
    !suppliers || beyond || (!merged && supplierCount.status === 'fulfilled' && !supplierTake) ? Promise.resolve([]) : prisma.supplier.findMany({
      where: suppliers, select: listingSupplierSelect, orderBy, skip: merged ? 0 : offset, take: supplierCount.status === 'fulfilled' ? supplierTake : listingPageSize,
    }),
    !prospects || beyond || !prospectTake ? Promise.resolve([]) : prisma.discoveryProspect.findMany({
      where: prospects, select: listingProspectSelect, orderBy, skip: merged ? 0 : Math.max(0, offset - supplierTotal), take: prospectTake,
    }),
  ]);
  const ownedRows = owned.status === 'fulfilled' ? owned.value : [];
  let rows: { view: ListingView; createdAt?: Date; supplier?: (typeof ownedRows)[number] }[] = [
    ...ownedRows.flatMap(supplier => { const view = supplierListing(supplier); return view ? [{ view, createdAt: supplier.createdAt, supplier }] : []; }),
    ...(independent.status === 'fulfilled' ? independent.value : []).map(row => ({ view: prospectListing(row), createdAt: row.createdAt })),
  ];
  if (merged) {
    rows = rows.sort((a, b) => sort === 'newest'
      ? (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0) || a.view.id.localeCompare(b.view.id)
      : a.view.name.localeCompare(b.view.name, 'en', { sensitivity: 'base' }) || a.view.id.localeCompare(b.view.id),
    ).slice(offset, offset + listingPageSize);
  }
  const failure = [supplierCount, prospectCount, owned, independent].find(result => result.status === 'rejected');
  return {
    listings: rows.map(row => row.view),
    suppliers: rows.flatMap(row => row.supplier ? [row.supplier] : []),
    total,
    error: failure?.status === 'rejected' ? failure.reason as unknown : undefined,
  };
}
