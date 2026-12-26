/**
 * The homepage's listing sections. Every card is a live database record, no business
 * appears twice, and a section without enough to show is left out.
 */
import { pickListings, recentListings } from '@/lib/relatedListings';
import { similarListings } from '@/lib/similarCategory';
import type { ListingView } from '@/lib/listingView';

export type HomeSection = {
  id: string; title: string; href: string; linkLabel: string; note?: string; listings: ListingView[];
};

/** Towns of the Western Province outside the numbered Colombo districts. */
export const westernTowns = [
  'Battaramulla', 'Beruwala', 'Dehiwala', 'Gampaha', 'Homagama', 'Ja-Ela', 'Kaduwela', 'Kalutara', 'Kelaniya', 'Kiribathgoda',
  'Kotte', 'Maharagama', 'Malabe', 'Moratuwa', 'Mount Lavinia', 'Nawala', 'Negombo', 'Nugegoda', 'Panadura', 'Piliyandala',
  'Rajagiriya', 'Sri Jayawardenepura Kotte', 'Wattala',
];

/** Takes sections in order, each skipping what an earlier one showed. */
export function arrangeSections(sections: readonly HomeSection[], shown: Set<string> = new Set(), { size = 8, minimum = 3 } = {}) {
  return sections.flatMap(section => {
    const listings = section.listings.filter(listing => !shown.has(listing.id)).slice(0, size);
    if (listings.length < minimum) return [];
    listings.forEach(listing => shown.add(listing.id));
    return [{ ...section, listings }];
  });
}

export async function homeSections(coffee: readonly ListingView[]) {
  const safe = (query: Promise<ListingView[]>, name: string) => query.catch(error => { console.error('Homepage ' + name, error); return [] as ListingView[]; });
  const take = 24;
  const startsColombo = { startsWith: 'Colombo', mode: 'insensitive' as const };
  const [bakeries, restaurants, colombo, western, recent] = await Promise.all([
    safe(pickListings(similarListings('bakery').where, { take }), 'bakeries'),
    safe(pickListings(similarListings('restaurant').where, { take }), 'restaurants'),
    safe(pickListings({ suppliers: { makerTown: startsColombo }, prospects: { area: startsColombo } }, { take, newest: true }), 'Colombo'),
    safe(pickListings({
      suppliers: { makerTown: { in: westernTowns, mode: 'insensitive' } },
      // Map imports are limited to the Western Province, so their labels say where they are.
      prospects: { OR: [{ area: { in: westernTowns, mode: 'insensitive' } }, { labels: { hasSome: ['osm', 'overture'] }, NOT: { area: startsColombo } }] },
    }, { take }), 'Western Province'),
    safe(recentListings(take), 'recent businesses'),
  ]);
  return {
    categories: [
      { id: 'coffee-shops', title: 'Coffee shops to visit', href: '/explore/coffee-cafes', linkLabel: 'All coffee shops', listings: [...coffee] },
      { id: 'bakeries', title: 'Bakeries worth discovering', href: '/explore/bakeries', linkLabel: 'All bakeries', listings: bakeries },
      { id: 'restaurants', title: 'Restaurants to explore', href: '/explore/restaurants', linkLabel: 'All restaurants', listings: restaurants },
    ] satisfies HomeSection[],
    places: [
      { id: 'colombo', title: 'Discover Colombo', href: '/discover?area=Colombo', linkLabel: 'All in Colombo', listings: colombo },
      { id: 'western-province', title: 'Explore the Western Province', href: '/discover', linkLabel: 'Browse all businesses', listings: western },
      { id: 'recently-added', title: 'Recently added businesses', href: '/discover?sort=newest', linkLabel: 'See the newest', listings: recent },
    ] satisfies HomeSection[],
  };
}
