/**
 * Pages such as "Coffee shops and cafés in Kandy", built from live listings.
 *
 * A town gets an indexable page only when enough real businesses are listed there, so
 * pages appear and disappear with the directory and none is written for a keyword alone.
 */
import prisma from '@/lib/prisma';
import { directoryProspectWhere } from '@/lib/discovery';
import { publicMakerWhere } from '@/lib/makers';
import { areaKey } from '@/lib/listingMatch';
import { departmentPath } from '@/lib/foodDepartments';
import { pickListings, specificTown } from '@/lib/relatedListings';
import { similarListings } from '@/lib/similarCategory';
import { businessTypeForCategory } from '@/lib/requestOptions';
import type { BusinessType } from '@/lib/businessTypes';
import type { ListingView } from '@/lib/listingView';

/** Fewer listings than this is thin content: the page still works but stays out of search. */
export const minimumTownListings = 3;

type TownDepartment = { type: BusinessType; title: string; many: string; one: string };

/** Only departments whose category means the same in both tables. */
export const townDepartments: Readonly<Record<string, TownDepartment>> = {
  'coffee-cafes': { type: 'cafe', title: 'Coffee Shops & Cafés', many: 'coffee shops and cafés', one: 'coffee shop' },
  restaurants: { type: 'restaurant', title: 'Restaurants', many: 'restaurants', one: 'restaurant' },
  bakeries: { type: 'bakery', title: 'Bakeries & Cakes', many: 'bakeries', one: 'bakery' },
  caterers: { type: 'caterer', title: 'Caterers', many: 'caterers', one: 'catering business' },
  groceries: { type: 'grocery', title: 'Grocery Shops', many: 'grocery shops', one: 'grocery shop' },
  farms: { type: 'farm', title: 'Farms & Growers', many: 'farms and growers', one: 'farm' },
  'mobile-food': { type: 'mobile_food', title: 'Food Trucks & Pop-Ups', many: 'food trucks and pop-ups', one: 'food truck' },
};
const departmentSlugs = Object.keys(townDepartments);

export type Town = { name: string; slug: string };
export type TownPage = Town & { department: string; path: string; count: number };

/** "Colombo 07" belongs to Colombo. Areas that only name a province or the country have no town. */
export function townOf(area: string | null | undefined): Town | null {
  const place = specificTown(area?.replace(/,\s*sri lanka\s*$/i, ''));
  if (!place) return null;
  const name = place.replace(/\s+\d{1,2}$/, '').trim();
  const slug = name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return slug ? { name, slug } : null;
}

export const townPath = (department: string, slug: string) => departmentPath(department) + '/' + slug;

/** Towns by number of listings, then name. */
export function countTowns(department: string, areas: readonly (string | null | undefined)[]): TownPage[] {
  const towns = new Map<string, TownPage>();
  for (const area of areas) {
    const town = townOf(area);
    if (!town) continue;
    const page = towns.get(town.slug) ?? { ...town, department, path: townPath(department, town.slug), count: 0 };
    page.count++;
    towns.set(town.slug, page);
  }
  return [...towns.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

/** Every town page with enough listings to be worth searching for. */
export async function townPages(): Promise<TownPage[]> {
  const types = departmentSlugs.map(slug => townDepartments[slug].type);
  const [suppliers, prospects] = await Promise.all([
    prisma.supplier.findMany({ where: { AND: [publicMakerWhere, { businessType: { in: types } }] }, select: { businessType: true, makerTown: true } }),
    prisma.discoveryProspect.findMany({ where: directoryProspectWhere, select: { category: true, area: true } }),
  ]);
  return departmentSlugs.flatMap(slug => {
    const { type } = townDepartments[slug];
    const wanted = similarListings(type).where.prospects.category;
    const categories = typeof wanted === 'string' ? [wanted] : wanted.in;
    return countTowns(slug, [
      ...suppliers.filter(row => row.businessType === type).map(row => row.makerTown),
      ...prospects.filter(row => categories.includes(row.category)).map(row => row.area),
    ]).filter(town => town.count >= minimumTownListings);
  });
}

/** Town pages are extra links on other pages, so a failure leaves them out instead of breaking the page. */
export const townLinks = async (match: (page: TownPage) => boolean = () => true) =>
  (await townPages().catch(error => { console.error('Town pages unavailable', error); return [] as TownPage[]; })).filter(match);

/** The town page a listing belongs on, when there is one. */
export async function townPageFor(category: string, area: string | null) {
  const town = townOf(area), type = businessTypeForCategory(category);
  const department = departmentSlugs.find(slug => townDepartments[slug].type === type);
  if (!town || !department) return undefined;
  return (await townLinks(page => page.department === department && page.slug === town.slug))[0];
}

export async function townListings(department: string, slug: string): Promise<{ town: Town; listings: ListingView[] } | null> {
  const kind = Object.hasOwn(townDepartments, department) ? townDepartments[department] : undefined;
  if (!kind || !/^[a-z0-9-]{1,80}$/.test(slug)) return null;
  const all = await pickListings(similarListings(kind.type).where, { take: 1000 });
  const listings = all.filter(listing => townOf(listing.location)?.slug === slug);
  const town = townOf(listings[0]?.location);
  return town ? { town, listings } : null;
}

/** Numbered districts with their businesses, when a city has more than one. */
export function byDistrict(listings: readonly ListingView[]) {
  const districts = new Map<string, { name: string; listings: ListingView[] }>();
  for (const listing of listings) {
    const name = listing.location?.trim() ?? '';
    if (!/\s\d{1,2}$/.test(name)) continue;
    const key = areaKey(name);
    districts.set(key, { name, listings: [...(districts.get(key)?.listings ?? []), listing] });
  }
  return districts.size > 1 ? [...districts.values()].sort((a, b) => a.name.localeCompare(b.name, 'en', { numeric: true })) : [];
}

export function nameList(names: readonly string[]) {
  return names.length < 2 ? names.join('') : names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1];
}

/** Heading, title and description, all counted from the listings on the page. */
export function townCopy(department: string, town: Town, listings: readonly ListingView[]) {
  const { title, many, one } = townDepartments[department];
  const count = listings.length;
  const examples = nameList(listings.slice(0, 3).map(listing => listing.name));
  const heading = many[0].toUpperCase() + many.slice(1) + ' in ' + town.name;
  const intro = `${count} ${count === 1 ? one : many} listed in ${town.name}, Sri Lanka${count > 3 ? ', including ' : ': '}${examples}.`;
  const full = intro + ' See what each one offers and contact them directly.';
  return { heading, title: `${title} in ${town.name}`, intro, description: full.length <= 160 ? full : intro.length <= 160 ? intro : intro.slice(0, 157).trimEnd() + '...' };
}
