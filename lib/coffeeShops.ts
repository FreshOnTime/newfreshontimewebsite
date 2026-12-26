// Live coffee shops, kept apart from roasters and online sellers so nobody looking for a seat lands on a web shop.
import prisma from '@/lib/prisma';
import { directoryProspectWhere, publicProspectSelect, type PublicProspect } from '@/lib/discovery';
import { publicMakerWhere } from '@/lib/makers';
import { publicPhone } from '@/lib/makerContacts';
import { areaKey } from '@/lib/listingMatch';
import { coffeeShopCategories, roasterCategory } from '@/lib/requestOptions';
import { prospectListing, supplierListing, type ListingView } from '@/lib/listingView';

type SupplierCard = {
  id: string; name: string; makerHandle: string | null; makerBio: string | null; makerTown: string | null;
  businessType: string | null; businessCover: string | null; businessLogo: string | null;
};
export type CoffeeListing = { name: string; town: string; orders: boolean; bookings: boolean; view: ListingView } & (
  { page: SupplierCard; listing?: never } | { listing: PublicProspect; page?: never }
);
export type CoffeeFilters = { q?: string; town?: string; orders?: boolean; bookings?: boolean };

const supplierSelect = {
  id: true, name: true, makerHandle: true, makerBio: true, makerTown: true, businessType: true, businessCover: true, businessLogo: true,
  makerWhatsApp: true, requestOptions: true, businessSpecialties: true, businessOfferingLabels: true,
} as const;

function takes(option: 'orders' | 'bookings', number: string | null, options: string[]) {
  return !!publicPhone(number) && options.includes(option);
}

async function load(where: { suppliers: object; listings: object }): Promise<CoffeeListing[]> {
  const [suppliers, listings] = await Promise.all([
    prisma.supplier.findMany({ where: { AND: [publicMakerWhere, where.suppliers] }, select: supplierSelect, orderBy: [{ name: 'asc' }, { id: 'asc' }], take: 500 }),
    prisma.discoveryProspect.findMany({
      where: { AND: [directoryProspectWhere, where.listings] }, select: { ...publicProspectSelect, whatsapp: true, requestOptions: true },
      orderBy: [{ name: 'asc' }, { id: 'asc' }], take: 500,
    }),
  ]);
  return [
    ...suppliers.map(supplier => {
      const { makerWhatsApp, requestOptions, businessSpecialties, businessOfferingLabels, ...page } = supplier;
      return {
        name: page.name, town: page.makerTown ?? '', orders: takes('orders', makerWhatsApp, requestOptions), bookings: takes('bookings', makerWhatsApp, requestOptions), page,
        // publicMakerWhere guarantees a page address.
        view: supplierListing(supplier)!,
      };
    }),
    ...listings.map(row => {
      const { whatsapp, requestOptions, ...listing } = row;
      return { name: listing.name, town: listing.area ?? '', orders: takes('orders', whatsapp, requestOptions), bookings: takes('bookings', whatsapp, requestOptions), listing, view: prospectListing(row) };
    }),
  ];
}

export const sitDownShops = () => load({ suppliers: { businessType: 'cafe' }, listings: { category: { in: coffeeShopCategories } } });

export const coffeeRoasters = () => load({
  suppliers: {
    businessType: { not: 'cafe' },
    OR: [{ canonicalProspects: { some: { category: roasterCategory } } }, { businessOfferingLabels: { hasSome: ['Coffee roaster', 'Coffee', 'Coffee beans'] } }],
  },
  listings: { category: roasterCategory },
});

/** "Colombo" includes Colombo 3 and Colombo 7. A district only matches itself. */
export function inTown(town: string, wanted: string) {
  const have = areaKey(town), want = areaKey(wanted);
  return !want || have === want || !/\d/.test(want) && have.startsWith(want) && /^\d+$/.test(have.slice(want.length));
}

export function filterCoffee(shops: readonly CoffeeListing[], { q = '', town = '', orders, bookings }: CoffeeFilters) {
  const term = q.trim().toLowerCase();
  return shops.filter(shop => (!term || shop.name.toLowerCase().includes(term))
    && inTown(shop.town, town) && (!orders || shop.orders) && (!bookings || shop.bookings));
}

/** Every town with a live listing, plus the city when only its districts are recorded. */
export function townChoices(shops: readonly CoffeeListing[]) {
  const towns = new Set<string>();
  for (const { town } of shops) {
    if (!town) continue;
    towns.add(town);
    const city = town.replace(/\s+\d+$/, '');
    if (city !== town) towns.add(city);
  }
  return [...towns].sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
}
