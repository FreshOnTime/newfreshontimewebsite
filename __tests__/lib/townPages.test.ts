jest.mock('@/lib/prisma', () => ({ __esModule: true, default: { supplier: { findMany: jest.fn() }, discoveryProspect: { findMany: jest.fn() } } }));
import prisma from '@/lib/prisma';
import { byDistrict, countTowns, minimumTownListings, nameList, townCopy, townDepartments, townListings, townOf, townPages } from '@/lib/townPages';
import { placeDescription, placeJsonLd, placeTitle } from '@/lib/placeSeo';
import { getDepartment } from '@/lib/foodDepartments';
import { classifySitemapPath } from '@/lib/verticalSitemaps';
import { isPublicSitemapPath } from '@/lib/sitemapPaths';
import type { ListingView } from '@/lib/listingView';

const suppliers = prisma.supplier.findMany as jest.Mock, prospects = prisma.discoveryProspect.findMany as jest.Mock;
const row = (id: string, area: string | null, category = 'Café') => ({ id, name: 'Shop ' + id, category, area, products: null, createdAt: new Date() });
beforeEach(() => { suppliers.mockReset().mockResolvedValue([]); prospects.mockReset().mockResolvedValue([]); });

it('groups districts under their city and ignores areas that are not a town', () => {
  expect(townOf('Colombo 07')).toEqual({ name: 'Colombo', slug: 'colombo' });
  expect(townOf('Galle Fort, Sri Lanka')).toEqual({ name: 'Galle Fort', slug: 'galle-fort' });
  for (const area of [null, '', 'Western Province', 'Sri Lanka']) expect(townOf(area)).toBeNull();
  expect(countTowns('coffee-cafes', ['Colombo 07', 'Colombo 3', 'Kandy', null]).map(t => [t.path, t.count]))
    .toEqual([['/explore/coffee-cafes/colombo', 2], ['/explore/coffee-cafes/kandy', 1]]);
});

it('lists only towns with enough real businesses, counting both kinds of listing', async () => {
  suppliers.mockResolvedValue([{ businessType: 'cafe', makerTown: 'Kandy' }]);
  prospects.mockResolvedValue([row('a', 'Kandy'), row('b', 'Kandy'), row('c', 'Ella'), row('d', 'Kandy', 'Bakery'), row('e', 'Kandy', 'Coffee')]);
  const pages = await townPages();
  expect(minimumTownListings).toBe(3);
  expect(pages.map(p => [p.path, p.count])).toEqual([['/explore/coffee-cafes/kandy', 3]]);
  for (const { path } of pages) { expect(isPublicSitemapPath(path)).toBe(true); expect(classifySitemapPath(path)).toBe('locations'); }
  expect(classifySitemapPath('/explore/coffee-cafes')).toBe('other');
});

it('finds a town by address and refuses unknown departments and towns', async () => {
  prospects.mockResolvedValue([row('a', 'Colombo 07'), row('b', 'Colombo 03'), row('c', 'Kandy')]);
  const found = await townListings('coffee-cafes', 'colombo');
  expect(found?.town.name).toBe('Colombo');
  expect(found?.listings.map(l => l.id)).toEqual(['a', 'b']);
  expect(await townListings('coffee-cafes', 'jaffna')).toBeNull();
  expect(await townListings('constructor', 'kandy')).toBeNull();
  expect(await townListings('coffee-cafes', '../kandy')).toBeNull();
});

it('writes copy from the listings, with a title and description that fit search results', () => {
  const view = (name: string, location: string) => ({ id: name, name, location } as ListingView);
  const listings = [view('One', 'Colombo 07'), view('Two', 'Colombo 07'), view('Three', 'Colombo 3'), view('Four', 'Colombo 03')];
  const copy = townCopy('coffee-cafes', { name: 'Colombo', slug: 'colombo' }, listings);
  expect(copy).toMatchObject({ heading: 'Coffee shops and cafés in Colombo', title: 'Coffee Shops & Cafés in Colombo' });
  expect(copy.intro).toBe('4 coffee shops and cafés listed in Colombo, Sri Lanka, including One, Two and Three.');
  expect(townCopy('restaurants', { name: 'Kandy', slug: 'kandy' }, listings.map(l => ({ ...l, name: 'A very long restaurant name '.repeat(4) }))).description.length).toBeLessThanOrEqual(160);
  expect(byDistrict(listings).map(d => [d.name, d.listings.length])).toEqual([['Colombo 03', 2], ['Colombo 07', 2]]);
  expect(byDistrict(listings.slice(0, 2))).toEqual([]);
  expect(nameList(['A', 'B', 'C'])).toBe('A, B and C');
  for (const slug of Object.keys(townDepartments)) expect(getDepartment(slug)).toBeDefined();
});

it('names the town for an independent listing and adds no address, rating or hours it does not hold', () => {
  const place = { name: 'Test Café', category: 'Café', area: 'Kandy', products: 'Filter coffee', website: 'https://example.org/' };
  expect(placeTitle(place)).toBe('Test Café | Café in Kandy');
  expect(placeDescription(place)).toBe('Test Café: Café in Kandy, Sri Lanka. Filter coffee. See contact links and similar businesses on FreshPick.');
  expect(placeDescription({ ...place, area: null, products: null })).toContain('Café in Sri Lanka.');
  expect(placeDescription({ ...place, products: 'word '.repeat(80) }).length).toBeLessThanOrEqual(155);
  const { about } = placeJsonLd(place, '/places/a', ['https://example.org/', 'https://www.instagram.com/test/']);
  expect(about).toMatchObject({ '@type': 'Organization', sameAs: ['https://www.instagram.com/test/'], address: { addressLocality: 'Kandy', addressCountry: 'LK' } });
  for (const key of ['streetAddress', 'aggregateRating', 'openingHours']) expect(JSON.stringify(about)).not.toContain(key);
  expect(placeJsonLd({ ...place, area: 'Western Province' }, '/places/a', []).about).not.toHaveProperty('address');
});
