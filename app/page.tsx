import DiscoveryPreferences from '@/components/discovery/DiscoveryPreferences';
import StartHere from '@/components/discovery/StartHere';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowUpRight } from 'lucide-react';
import { BusinessCard } from '@/components/discovery/BusinessCard';
import { DiscoveryChapters } from '@/components/discovery/Editorial';
import HomeCover from '@/components/discovery/HomeCover';
import DayStory from '@/components/home/DayStory';
import HomeShelf from '@/components/home/HomeShelf';
import HomeStatement from '@/components/home/HomeStatement';
import HomeTiles from '@/components/home/HomeTiles';
import styles from '@/components/home/home.module.css';
import HomeNewsletter from '@/components/newsletter/HomeNewsletter';
import { getPageConfig } from '@/lib/sitePages';
import { selectableBusinessTypes } from '@/lib/businessTypes';
import { foodKinds } from '@/lib/makers';
import { publicMakerWhere } from '@/lib/makers';
import prisma from '@/lib/prisma';
import ListingGrid from '@/components/listings/ListingGrid';
import ListingRows from '@/components/listings/ListingRows';
import { arrangeSections, homeSections } from '@/lib/homeListings';
import { sitDownShops } from '@/lib/coffeeShops';
import TownLinks from '@/components/discovery/TownLinks';
import { townLinks } from '@/lib/townPages';
import { pageMetadata } from '@/lib/seo';

export const dynamic = 'force-dynamic';

export async function generateMetadata() {
  const config = await getPageConfig('home');
  return pageMetadata({ path: '/', title: config.seoTitle, description: config.seoDescription });
}

/** Short names for the tabs; each list keeps its full title for screen readers. */
const tabLabels: Record<string, string> = {
  'coffee-shops': 'Coffee shops', bakeries: 'Bakeries', restaurants: 'Restaurants',
  colombo: 'Colombo', 'western-province': 'Western Province', 'recently-added': 'Just added',
};

export default async function Home() {
  const config = await getPageConfig('home');
  const enabled = config.sections.filter(s => s.enabled);
  const directory = enabled.find(s => s.id === 'profiles' || s.id === 'newBusinesses');
  const journal = enabled.find(s => s.id === 'journal');
  const newsletter = enabled.find(s => s.id === 'newsletter');
  const business = enabled.find(s => s.id === 'business');
  // Only live listings. A section is not rendered when it has too little to show.
  const coffee = (await sitDownShops().catch(error => { console.error('Homepage coffee shops', error); return []; })).map(shop => shop.view);
  const { categories, places } = await homeSections(coffee);
  // A business appears once: anything shown in an earlier section is left out of later ones.
  const shown = new Set<string>();
  const categorySections = arrangeSections(categories, shown);
  const latest = directory ? await prisma.supplier.findMany({
    where: { ...publicMakerWhere, businessType: { in: selectableBusinessTypes } },
    take: 4 + shown.size,
    orderBy: [{ makerHomepageFeatured: 'desc' }, { createdAt: 'desc' }, { id: 'asc' }],
    select: {
      id: true, name: true, makerHandle: true, makerTown: true, makerBio: true,
      businessType: true, businessCover: true, businessLogo: true, makerWhatsApp: true, requestOptions: true,
      businessSpecialties: true, businessOfferingLabels: true,
      makerItems: {
        where: { published: true, moderationBlocked: false, kind: { in: [...foodKinds] }, image: { not: null } },
        orderBy: [{ name: 'asc' }, { id: 'asc' }], take: 1, select: { image: true },
      },
    },
  }).catch(error => { console.error('Homepage local businesses', error); return []; }) : [];
  const providers = latest.filter(business => !shown.has(business.id)).slice(0, 4);
  providers.forEach(business => shown.add(business.id));
  const placeSections = arrangeSections(places, shown);
  const towns = (await townLinks()).slice(0, 12);
  const tabs = (sections: typeof categorySections) => sections.map(({ id, title, href, linkLabel }) => ({ id, label: tabLabels[id] ?? title, href, linkLabel }));

  return (
    <div className="fp26-home fp-discovery-home fp2-home">
      <HomeCover
        pathsEnabled={enabled.some(s => s.id === 'paths')}
        title={['Good things are closer than you think.', 'Discover something worth experiencing.'].includes(config.title)
          ? 'Good food, close\u00a0to\u00a0home.' : config.title}
        eyebrow={config.eyebrow === 'Discover local. Live better.' ? 'FreshPick, Sri Lanka' : config.eyebrow}
        description={config.description === 'Discover independent brands, local products, places to eat and the people behind them.'
          ? 'Explore fresh groceries, local food brands and places to eat across Sri Lanka.' : config.description}
      />
      <HomeStatement titleId="freshpick-discovery-title" title="What is FreshPick?" />
      <DayStory />
      {categorySections.length > 0 && <HomeShelf id="by-craving" title="Places to try" tabs={tabs(categorySections)} layout="rail">
        {categorySections.map(section => <ListingGrid key={section.id} listings={section.listings} rail label={section.title} />)}
      </HomeShelf>}
      {providers.length > 0 && <section className={styles.local} data-home-section="independent-providers" aria-labelledby="home-local">
        <div>
          <h2 id="home-local">Run by their owners</h2>
          <p className={styles.localIntro}>Local food businesses that manage their own FreshPick page.</p>
          <Link className={styles.localLink} href="/discover">Browse all businesses <ArrowUpRight size={17} aria-hidden="true" /></Link>
        </div>
        <div className={styles.localCards}>
          {providers.map(v => <BusinessCard key={v.id} business={v} fallback={v.makerItems[0]?.image} />)}
        </div>
      </section>}
      {placeSections.length > 0 && <HomeShelf id="by-place" title="Find it near you" tabs={tabs(placeSections)} layout="rows">
        {placeSections.map(section => <ListingRows key={section.id} listings={section.listings} />)}
      </HomeShelf>}
      {towns.length > 0 && <div className="fp26-shell" data-home-section="by-town"><TownLinks id="home-by-town" title="Browse by town" towns={towns} named /></div>}
      <HomeTiles />
      {journal && <section className="fp26-shell fp-home-panel fp-home-journal" data-home-section="journal">
        <DiscoveryChapters title={journal.title} />
      </section>}
      {business && <section className={styles.business} data-home-section="business">
        <div className={styles.businessPhoto}><Image src="/images/editorial/restaurant-kitchen.webp" alt="" fill sizes="100vw" /></div>
        <h2>{business.title === 'Put your food on the map' ? 'Grow your food business' : business.title}</h2>
        <p>{business.intro || 'Create a free profile so customers can find and contact you.'}</p>
        <Link className="fp26-action" href="/join">List your business <ArrowUpRight size={17} aria-hidden="true" /></Link>
      </section>}
      <section className={styles.more} aria-label="More from FreshPick">
        <details>
          <summary>Explore all FreshPick experiences</summary>
          <StartHere/>
          <nav aria-label="Local guides and collections">
            <Link href="/discover?scope=providers">Independent food providers</Link>
            <Link href="/for-businesses">For businesses</Link>
            <Link href="/locations/colombo">Where to eat in Colombo</Link>
            <Link href="/seasonal">Seasonal collections</Link>
            <Link href="/how-it-works">How FreshPick works</Link>
          </nav>
        </details>
        <details className={styles.preferences}>
          <summary>Personalise discovery</summary>
          <DiscoveryPreferences/>
        </details>
      </section>
      {newsletter && <HomeNewsletter title={newsletter.title} intro={newsletter.intro} />}
    </div>
  );
}
