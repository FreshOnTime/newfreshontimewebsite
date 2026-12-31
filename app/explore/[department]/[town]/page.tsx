import Link from 'next/link';
import { cache } from 'react';
import { notFound } from 'next/navigation';
import TownLinks from '@/components/discovery/TownLinks';
import DiscoveryHero from '@/components/listings/DiscoveryHero';
import ListingGrid from '@/components/listings/ListingGrid';
import { departmentPath, getDepartment } from '@/lib/foodDepartments';
import { collectionJsonLd } from '@/lib/searchDiscovery';
import { breadcrumbJsonLd, pageMetadata, serializeJsonLd } from '@/lib/seo';
import { byDistrict, minimumTownListings, nameList, townCopy, townDepartments, townLinks, townListings, townPath } from '@/lib/townPages';

type Props = { params: Promise<{ department: string; town: string }> };
export const dynamic = 'force-dynamic';
/** Shared by the metadata and the page. */
const find = cache(townListings);

export async function generateMetadata({ params }: Props) {
  const { department, town: slug } = await params;
  const found = await find(department, slug);
  if (!found) return { robots: { index: false } };
  const { title, description } = townCopy(department, found.town, found.listings);
  return {
    ...pageMetadata({ path: townPath(department, slug), title, description }),
    // Too few businesses to answer the search. The page still works for anyone who has the link.
    ...(found.listings.length < minimumTownListings ? { robots: { index: false, follow: true } } : {}),
  };
}

export default async function TownPage({ params }: Props) {
  const { department, town: slug } = await params;
  const found = await find(department, slug);
  const parent = getDepartment(department);
  if (!found || !parent) notFound();
  const { town, listings } = found;
  const { many } = townDepartments[department];
  const { heading, intro, description } = townCopy(department, town, listings);
  const path = townPath(department, slug);
  const districts = byDistrict(listings);
  const requests = (option: 'orders' | 'bookings') => listings.filter(listing => listing.options.includes(option)).map(listing => listing.name);
  const orders = requests('orders'), bookings = requests('bookings');
  const pages = await townLinks(page => page.path !== path && (page.department === department || page.slug === slug));
  return <div className="fp26-shell fp26-directory fpl-discovery">
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbJsonLd([{ name: 'Explore', path: '/explore' }, { name: parent.title, path: departmentPath(department) }, { name: town.name, path }])) }} />
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(collectionJsonLd(path, heading, description, listings.map(listing => ({ name: listing.name, path: listing.href })))) }} />
    <nav className="fpl-crumbs" aria-label="Breadcrumb"><Link href="/explore">Explore</Link><span aria-hidden="true">/</span><Link href={departmentPath(department)}>{parent.title}</Link></nav>
    <DiscoveryHero title={heading} description={intro} photo={parent.image || undefined} />
    <ListingGrid listings={listings} label={heading} heading="h2" />
    {(districts.length > 0 || orders.length > 0 || bookings.length > 0) && <div className="pt-10"><div className="fp26-reading">
      {districts.length > 0 && <>
        <h2>Which part of {town.name} are they in?</h2>
        <ul>{districts.map(district => <li key={district.name}><strong>{district.name}:</strong> {nameList(district.listings.map(listing => listing.name))}</li>)}</ul>
      </>}
      {orders.length > 0 && <><h2>Who takes orders on WhatsApp?</h2><p>{nameList(orders)}. An order is not confirmed until the business replies.</p></>}
      {bookings.length > 0 && <><h2>Who takes table or event bookings on WhatsApp?</h2><p>{nameList(bookings)}. A booking is not confirmed until the business replies.</p></>}
    </div></div>}
    <TownLinks id="other-towns" title={parent.title + ' in other towns'} towns={pages.filter(page => page.department === department)} />
    <TownLinks id="same-town" title={'More food in ' + town.name} towns={pages.filter(page => page.department !== department)} named />
    <section className="fp26-guide-section" aria-labelledby="add-business">
      <div className="fpl-home-head"><h2 id="add-business">Missing from this list?</h2><Link href="/join">List your business for free</Link></div>
      <p className="fpl-muted">This page shows {many} with a FreshPick listing, not every one in {town.name}. The order is not a ranking. Confirm opening hours, prices and the exact address with the business.</p>
    </section>
  </div>;
}
