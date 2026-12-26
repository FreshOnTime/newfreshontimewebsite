import prisma from '@/lib/prisma';
import { publicProspectWhere } from '@/lib/discovery';
import { publicMakerWhere } from '@/lib/makers';
import { editorialDiscoveries } from '@/lib/editorialDiscoveries';
import { sameBusiness } from '@/lib/listingMatch';

export type EditorialListings = Map<string, string | null>;

/**
 * Editorial picks that must not be shown as picks: the business has its own live listing
 * (mapped to that page) or asked not to be listed (mapped to null).
 */
export async function editorialListings(): Promise<EditorialListings> {
  const found: EditorialListings = new Map();
  try {
    const [businesses, listings] = await Promise.all([
      prisma.supplier.findMany({ where: publicMakerWhere, select: { name: true, makerTown: true, makerHandle: true } }),
      prisma.discoveryProspect.findMany({
        where: { OR: [publicProspectWhere, { ownerResponse: 'declined' }] },
        select: { id: true, name: true, area: true, reviewStatus: true },
      }),
    ]);
    for (const pick of editorialDiscoveries) {
      // Picks often name only the city or country, so the name decides.
      const business = businesses.find(row => sameBusiness({ name: pick.name }, { name: row.name }));
      const listing = listings.find(row => sameBusiness({ name: pick.name }, { name: row.name }));
      if (business) found.set(pick.id, '/makers/' + business.makerHandle);
      else if (listing) found.set(pick.id, listing.reviewStatus === 'approved' ? '/places/' + listing.id : null);
    }
  } catch (error) {
    console.error('Editorial listing check unavailable', error);
  }
  return found;
}
