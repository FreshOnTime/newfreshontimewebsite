import prisma from '@/lib/prisma';import {publicMakerWhere} from '@/lib/makers';import {directoryProspectWhere} from '@/lib/discovery';
import Link from 'next/link';
import GroceryGuideLinks from '@/components/discovery/GroceryGuideLinks';
import { EditorialHeader } from '@/components/discovery/Editorial';
import { editorialMatches } from '@/lib/editorialDiscoveries';
import { breakfastTrailPath, breakfastTrailTitle } from '@/lib/breakfastTrail';
import { pageMetadata, breadcrumbJsonLd, serializeJsonLd } from '@/lib/seo';
import { collectionJsonLd } from '@/lib/searchDiscovery';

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
  const area={equals:'Colombo',mode:'insensitive' as const};
  const [makers,places]=await Promise.all([prisma.supplier.findMany({where:{...publicMakerWhere,makerTown:area},select:{name:true,makerHandle:true},orderBy:{name:'asc'},take:8}),prisma.discoveryProspect.findMany({where:{...directoryProspectWhere,area},select:{id:true,name:true,category:true},orderBy:{name:'asc'},take:8})]);
  const references = editorialMatches('dining', '', 'Colombo');
  const collection = collectionJsonLd(path, title, description,
    references.map(b => ({ name: b.name, path: b.url })));
  const breadcrumbs = breadcrumbJsonLd([{ name: 'Explore', path: '/explore' }, { name: 'Colombo', path }]);
  return <div className="fp26-shell">
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbs) }} />
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(collection) }} />
    <EditorialHeader eyebrow="Sri Lanka / Colombo" title={title} description={description} />
    <div className="fp26-reading">
      <h2 id="breakfast">Where can I get breakfast in Colombo 7?</h2>
      <p>For traditional hoppers, start at Upali’s by Nawaloka near Viharamahadevi Park.
        For café brunch, try Café Kumbuk on Thambiah Avenue or Department of Coffee on Philip Gunawardena Mawatha.
        The <Link href={breakfastTrailPath} className="underline">Colombo breakfast map</Link> lists all three addresses, directions and menus.</p>
      <h2 id="seafood">Where can I find crab in Colombo Fort?</h2>
      <p>Ministry of Crab is in the Old Dutch Hospital complex in Colombo Fort.
        Check the restaurant’s menu below and confirm crab sizes, current prices and reservations directly before visiting.</p>
      {makers.length>0&&<><h2>Published business profiles</h2>{makers.map(m=><p key={m.makerHandle}><Link href={"/makers/"+m.makerHandle}>{m.name}</Link></p>)}</>}
      {places.length>0&&<><h2>Independently reviewed listings</h2>{places.map(p=><p key={p.id}><Link href={"/places/"+encodeURIComponent(p.id)}>{p.name}</Link> · {p.category}</p>)}</>}
      <h2>Independent editorial references</h2>
      <p>These official links are editorial selections. Inclusion does not imply a ranking, paid recommendation or FreshPick membership.</p>
    </div>
    <div className="fp26-resultgrid">{references.map(b =>
      <article key={b.id} className="fp26-index">
        <p className="fp26-label">{b.area} / {b.category}</p><h3>{b.name}</h3><p>{b.description}</p>
        <a href={b.url} target="_blank" rel="noopener noreferrer" className="fp26-textlink">Visit {b.name}</a>
      </article>)}</div>
    <section className="fp26-guide-section"><h2>Explore Colombo and Sri Lankan food</h2>
      <div className="fp26-directory-tools">{links.map(l => <Link key={l.path} href={l.path}>{l.name}</Link>)}</div>
    </section>
    <GroceryGuideLinks topic="colombo" />
  </div>;
}
