import Link from 'next/link';
import { EditorialHeader, SectionHeading } from '@/components/discovery/Editorial';
import { DepartmentNav } from '@/components/discovery/DepartmentMenu';
import { EditorialPicks } from '@/components/discovery/Curated';
import { coffeeRoasters, filterCoffee, sitDownShops, townChoices, type CoffeeFilters } from '@/lib/coffeeShops';
import { editorialListings } from '@/lib/editorialVisibility';
import { editorialMatches } from '@/lib/editorialDiscoveries';
import { departmentPath } from '@/lib/foodDepartments';
import CoffeeCards from './CoffeeCards';

export default async function CoffeeShops({ title, description, eyebrow, filters }: {
  title: string; description: string; eyebrow: string; filters: CoffeeFilters;
}) {
  const path = departmentPath('coffee-cafes');
  const filtered = !!(filters.q || filters.town || filters.orders || filters.bookings);
  const results = await Promise.all([sitDownShops(), coffeeRoasters(), editorialListings()]).catch(error => {
    console.error('Coffee shops unavailable', error);
    return null;
  });
  const [shops, roasters, listed] = results ?? [[], [], undefined];
  const found = filterCoffee(shops, filters);
  const sellers = filterCoffee(roasters, filters);
  // Editorial picks fill the gap while few shops have pages. They cannot take orders or bookings.
  const showPicks = !filters.orders && !filters.bookings && editorialMatches('dining', filters.q ?? '', filters.town ?? '', 'cafe', listed).length > 0;

  return <div className="fp26-shell fp26-directory fp-coffee">
    <EditorialHeader eyebrow={eyebrow} title={title} description={description} />
    <form action={path} method="get" role="search" aria-label="Find a coffee shop" className="fp-coffee-filters">
      <label><span>Name</span><input type="search" name="q" defaultValue={filters.q} maxLength={100} placeholder="Coffee shop name" /></label>
      <label><span>Town</span><select name="town" defaultValue={filters.town ?? ''}>
        <option value="">All towns</option>
        {townChoices([...shops, ...roasters]).map(town => <option key={town} value={town}>{town}</option>)}
      </select></label>
      <fieldset><legend className="sr-only">WhatsApp requests</legend>
        <label><input type="checkbox" name="orders" value="1" defaultChecked={filters.orders} /> Takes orders</label>
        <label><input type="checkbox" name="bookings" value="1" defaultChecked={filters.bookings} /> Takes bookings</label>
      </fieldset>
      <button type="submit" className="fp26-action">Search</button>
    </form>
    {filtered && <p className="my-3"><Link href={path} className="fp26-textlink">Clear filters</Link></p>}
    {!results && <p role="alert" className="fp26-empty">We could not load coffee shops. <Link href={path} className="underline">Try again</Link></p>}

    <section className="fp26-guide-section" aria-label="Coffee shops to visit">
      <SectionHeading title="Coffee shops to visit" />
      {results && <p role="status" className="fp26-meta mb-3">{found.length} {found.length === 1 ? 'coffee shop' : 'coffee shops'}{filters.town ? ` in ${filters.town}` : ''}</p>}
      <CoffeeCards shops={found} />
      {results && !found.length && <p>{filtered ? 'No coffee shops match these filters. Try another town or clear a filter.' : 'Coffee shop pages are being added. Own one? '}{!filtered && <Link href="/join" className="underline">List it on FreshPick</Link>}</p>}
    </section>
    {sellers.length > 0 && <section className="fp26-guide-section" aria-label="Coffee roasters and online coffee shops">
      <SectionHeading title="Coffee roasters and online coffee shops" />
      <p className="fp26-meta mb-3">Beans and equipment to order. These are not necessarily places to sit.</p>
      <CoffeeCards shops={sellers} />
    </section>}
    {showPicks && <EditorialPicks group="dining" q={filters.q} area={filters.town} type="cafe" listed={listed} heading="Editorial picks" />}
    {/* Below the results, so that the filters stay on the first screen of a phone. */}
    <DepartmentNav active="coffee-cafes" />
  </div>;
}
