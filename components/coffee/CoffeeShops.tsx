import Link from 'next/link';
import { SectionHeading } from '@/components/discovery/Editorial';
import { DepartmentNav } from '@/components/discovery/DepartmentMenu';
import { EditorialPicks } from '@/components/discovery/Curated';
import { coffeeRoasters, filterCoffee, sitDownShops, townChoices, type CoffeeFilters } from '@/lib/coffeeShops';
import { editorialListings } from '@/lib/editorialVisibility';
import { editorialMatches } from '@/lib/editorialDiscoveries';
import { departmentPath } from '@/lib/foodDepartments';
import DiscoveryHero from '@/components/listings/DiscoveryHero';
import ResultsView from '@/components/listings/ResultsView';
import EmptyResults from '@/components/listings/EmptyResults';
import CoffeeCards from './CoffeeCards';
import { townLinks, townOf } from '@/lib/townPages';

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
  // Without other filters, a town with its own page is linked there rather than to a filtered list.
  const pages = filters.q || filters.orders || filters.bookings ? [] : await townLinks(page => page.department === 'coffee-cafes');
  const townHref = (town: string) => pages.find(page => page.slug === townOf(town)?.slug)?.path ?? chip({ town });
  const chip = (change: Partial<CoffeeFilters>) => {
    const next = { ...filters, ...change };
    const query = new URLSearchParams(Object.entries({ q: next.q, town: next.town, orders: next.orders ? '1' : '', bookings: next.bookings ? '1' : '' })
      .filter((entry): entry is [string, string] => !!entry[1]));
    return path + (query.size ? '?' + query : '');
  };

  return <div className="fp26-shell fp26-directory fp-coffee fpl-discovery">
    <DiscoveryHero eyebrow={eyebrow} title={title} description={description} photo={filtered ? undefined : '/images/editorial/cafe.webp'}>
      <form key={chip({})} action={path} method="get" role="search" aria-label="Find a coffee shop" className="fp-coffee-filters">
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
    </DiscoveryHero>
    <DepartmentNav active="coffee-cafes" />
    <nav className="fpl-chips" aria-label="Popular towns">
      <Link href={chip({ town: '' })} prefetch={false} aria-current={!filters.town ? 'page' : undefined}>All towns</Link>
      {popularTowns(shops).map(town => <Link key={town} href={townHref(town)} prefetch={false} aria-current={filters.town === town ? 'page' : undefined}>{town}</Link>)}
    </nav>
    {!results && <p role="alert" className="fp26-empty">We could not load coffee shops. <Link href={path} className="underline">Try again</Link></p>}

    <ResultsView toggle={found.length > 0} summary={<div className="fp26-resultbar">
      {/* The same result attributes as the other department pages. */}
      {results && <p role="status" data-query={filters.q ?? ''} data-kind="" data-type="cafe" data-specialty="">{found.length} {found.length === 1 ? 'coffee shop' : 'coffee shops'}{filters.town ? ` in ${filters.town}` : ''}</p>}
      {filtered && <Link href={path} className="fp26-textlink">Clear filters</Link>}
    </div>}>
      <section className="fp26-guide-section" aria-label="Coffee shops to visit">
        <SectionHeading title="Coffee shops to visit" />
        <CoffeeCards shops={found} />
        {results && !found.length && (filtered
          ? <EmptyResults title="No coffee shops match these filters." actions={[{ label: 'Show all coffee shops', href: path }, { label: 'Search everything', href: '/discover' }]}>Try another town or clear a filter.</EmptyResults>
          : <EmptyResults title="Coffee shop pages are being added." actions={[{ label: 'List it on FreshPick', href: '/join' }]}>Own one? Create a free page so customers can find you.</EmptyResults>)}
      </section>
      {sellers.length > 0 && <section className="fp26-guide-section" aria-label="Coffee roasters and online coffee shops">
        <SectionHeading title="Coffee roasters and online coffee shops" />
        <p className="fp26-meta mb-3">Beans and equipment to order. These are not necessarily places to sit.</p>
        <CoffeeCards shops={sellers} label="Coffee roasters and online coffee shops" />
      </section>}
      {showPicks && <EditorialPicks group="dining" q={filters.q} area={filters.town} type="cafe" listed={listed} heading="Editorial picks" />}
    </ResultsView>
  </div>;
}

/** The towns with the most coffee shops listed, counted from the listings themselves. */
function popularTowns(shops: readonly { town: string }[]) {
  const counts = new Map<string, number>();
  for (const { town } of shops) {
    const city = town.replace(/\s+\d+$/, '');
    if (city && city !== 'Western Province') counts.set(city, (counts.get(city) ?? 0) + 1);
  }
  return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 8).map(([town]) => town);
}
