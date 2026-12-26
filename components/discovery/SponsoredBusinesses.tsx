import prisma from '@/lib/prisma';
import { sponsoredBusinesses } from '@/lib/sponsorship';
import { listingSupplierSelect } from '@/lib/directoryListings';
import { supplierListing } from '@/lib/listingView';
import ListingGrid from '@/components/listings/ListingGrid';

export default async function SponsoredBusinesses() {
  const sponsors = await prisma.supplier.findMany({
    where: sponsoredBusinesses(),
    select: listingSupplierSelect,
    orderBy: [{sponsoredUntil:'asc'}, {id:'asc'}],
    take: 3,
  }).catch(() => []);
  const listings = sponsors.flatMap(sponsor => supplierListing(sponsor) ?? []);
  if (!listings.length) return null;
  return <aside className="my-8" aria-label="Sponsored businesses">
    <h2 className="mb-1 text-lg font-semibold">Sponsored</h2>
    <p className="mb-3 text-sm text-muted-foreground">Paid placements from local businesses</p>
    <ListingGrid listings={listings} label="Sponsored businesses" />
  </aside>;
}
