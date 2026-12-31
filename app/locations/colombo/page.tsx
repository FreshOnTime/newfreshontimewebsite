import { pagePhotos } from '@/lib/pagePhotos';
import Link from 'next/link';
import GroceryGuideLinks from '@/components/discovery/GroceryGuideLinks';
import { EditorialHeader } from '@/components/discovery/Editorial';
import { editorialMatches } from '@/lib/editorialDiscoveries';
import { editorialListings } from '@/lib/editorialVisibility';
import { breakfastTrailPath, breakfastTrailTitle } from '@/lib/breakfastTrail';
import { pageMetadata, breadcrumbJsonLd, serializeJsonLd } from '@/lib/seo';
import { collectionJsonLd } from '@/lib/searchDiscovery';
import ListingGrid from '@/components/listings/ListingGrid';
import TownLinks from '@/components/discovery/TownLinks';
import { townLinks } from '@/lib/townPages';
import { pickListings } from '@/lib/relatedListings';

const path = '/locations/colombo';
const title = 'Where to Eat in Colombo – Breakfast, Cafés & Seafood';
const description = 'Find hoppers and specialty coffee in Colombo 7 or seafood in Colombo Fort. Explore a breakfast map, café menus and official restaurant links.';
export const metadata = pageMetadata({ path, title, description });

const links = [
  { name: breakfastTrailTitle, path: breakfastTrailPath },
  { name: 'Colombo restaurants and cafés', path: '/eat-drink?area=Colombo' },
  { name: 'Colombo food businesses', path: '/makers?area=Colombo' },
  { name: 'Sri Lanka food guide', path: '/food-guide' },
  { name: 'Sri Lankan Food Atlas', path: '/food-atlas' },
  { name: 'Food guides and comparisons', path: '/guides' },
];

export const dynamic = 'force-dynamic';
export default async function Colombo() {
  const listed = await editorialListings();
  const inColombo = { startsWith: 'Colombo', mode: 'insensitive' as const };
  const businesses = await pickListings({ suppliers: { makerTown: inColombo }, prospects: { area: inColombo } }, { take: 8 })
    .catch(error => { console.error('Colombo listings unavailable', error); return []; });
  const references = editorialMatches('dining', '', 'Colombo').filter(b => listed.get(b.id) !== null)
    .map(b => ({ ...b, page: listed.get(b.id) }));
  const towns = await townLinks(page => page.slug === 'colombo');
  const collection = collectionJsonLd(path, title, description,
    references.map(b => ({ name: b.name, path: b.page ?? b.url })));
  const breadcrumbs = breadcrumbJsonLd([{ name: 'Explore', path: '/explore' }, { name: 'Colombo', path }]);
  return <div className="fp26-shell">
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbs) }} />
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(collection) }} />
    <EditorialHeader photo={pagePhotos.colombo} eyebrow="Sri Lanka / Colombo" title={title} description={description} />
    {businesses.length > 0 && <section className="fp26-guide-section" aria-labelledby="colombo-listings">
      <div className="fpl-home-head"><h2 id="colombo-listings">Businesses listed in Colombo</h2><Link href="/discover?area=Colombo">All in Colombo</Link></div>
      <ListingGrid listings={businesses} rail label="Businesses listed in Colombo" />
    </section>}
    <div className="fp26-reading">
      <h2 id="breakfast">Where can I get breakfast in Colombo 7?</h2>
      <p>For traditional hoppers, start at Upali’s by Nawaloka near Viharamahadevi Park.
        For café brunch, try Café Kumbuk on Thambiah Avenue or Department of Coffee on Philip Gunawardena Mawatha.
        The <Link href={breakfastTrailPath} className="underline">Colombo breakfast map</Link> lists all three addresses, directions and menus.</p>
      <h2 id="seafood">Where can I find crab in Colombo Fort?</h2>
      <p>Ministry of Crab is in the Old Dutch Hospital complex in Colombo Fort.
        Check the restaurant’s menu below and confirm crab sizes, current prices and reservations directly before visiting.</p>
      <h2>Independent editorial references</h2>
      <p>These official links are editorial selections. Inclusion does not imply a ranking, paid recommendation or FreshPick membership.</p>
    </div>
    <div className="fp26-resultgrid">{references.map(b =>
      <article key={b.id} className="fp26-index">
        <p className="fp26-label">{b.area} / {b.category}</p><h3>{b.name}</h3><p>{b.description}</p>
        {b.page ? <Link href={b.page} className="fp26-textlink">View {b.name} on FreshPick</Link>
          : <a href={b.url} target="_blank" rel="noopener noreferrer" className="fp26-textlink">Visit {b.name}</a>}
      </article>)}</div>
    <TownLinks id="colombo-categories" title="Browse Colombo by category" towns={towns} named />
    <section className="fp26-guide-section"><h2>Explore Colombo and Sri Lankan food</h2>
      <div className="fp26-directory-tools">{links.map(l => <Link key={l.path} href={l.path}>{l.name}</Link>)}</div>
    </section>
    <GroceryGuideLinks topic="colombo" />
  </div>;
}
