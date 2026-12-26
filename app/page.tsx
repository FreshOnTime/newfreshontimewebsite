import DiscoveryPreferences from '@/components/discovery/DiscoveryPreferences';
import StartHere from '@/components/discovery/StartHere';
import Link from 'next/link';
import { ArrowUpRight, MessageCircle, Search, Utensils } from 'lucide-react';
import { BusinessCard } from '@/components/discovery/BusinessCard';
import { DiscoveryChapters, SectionHeading } from '@/components/discovery/Editorial';
import HomeCover from '@/components/discovery/HomeCover';
import styles from '@/components/discovery/HomeCover.module.css';
import HomeNewsletter from '@/components/newsletter/HomeNewsletter';
import { getPageConfig } from '@/lib/sitePages';
import { selectableBusinessTypes } from '@/lib/businessTypes';
import { foodKinds } from '@/lib/makers';
import { publicMakerWhere } from '@/lib/makers';
import prisma from '@/lib/prisma';
import CoffeeCards from '@/components/coffee/CoffeeCards';
import { sitDownShops } from '@/lib/coffeeShops';
import { pageMetadata } from '@/lib/seo';

export const dynamic = 'force-dynamic';

export async function generateMetadata() {
  const config = await getPageConfig('home');
  return pageMetadata({ path: '/', title: config.seoTitle, description: config.seoDescription });
}

export default async function Home() {
  const config = await getPageConfig('home');
  const enabled = config.sections.filter(s => s.enabled);
  const directory = enabled.find(s => s.id === 'profiles' || s.id === 'newBusinesses');
  const journal = enabled.find(s => s.id === 'journal');
  const newsletter = enabled.find(s => s.id === 'newsletter');
  const business = enabled.find(s => s.id === 'business');
  // Only live listings. The section is not rendered at all when there are none.
  const coffee = (await sitDownShops().catch(error => { console.error('Homepage coffee shops', error); return []; })).slice(0, 6);
  // A business appears once: cafés already shown under coffee shops are left out below.
  const shownAsCoffee = coffee.flatMap(shop => shop.page ? [shop.page.id] : []);
  const latest = directory ? await prisma.supplier.findMany({
    where: { ...publicMakerWhere, businessType: { in: selectableBusinessTypes } },
    take: 3 + shownAsCoffee.length,
    orderBy: [{ makerHomepageFeatured: 'desc' }, { createdAt: 'desc' }, { id: 'asc' }],
    select: {
      id: true, name: true, makerHandle: true, makerTown: true, makerBio: true,
      businessType: true, businessCover: true, businessLogo: true,
      makerItems: {
        where: { published: true, moderationBlocked: false, kind: { in: [...foodKinds] }, image: { not: null } },
        orderBy: [{ name: 'asc' }, { id: 'asc' }], take: 1, select: { image: true },
      },
    },
  }).catch(error => { console.error('Homepage local businesses', error); return []; }) : [];
  const providers = latest.filter(business => !shownAsCoffee.includes(business.id)).slice(0, 3);

  return (
    <div className="fp26-home fp-discovery-home fp2-home">
      <div className="fp26-shell">
        <HomeCover
          pathsEnabled={enabled.some(s => s.id === 'paths')}
          title={['Good things are closer than you think.', 'Discover something worth experiencing.'].includes(config.title)
            ? 'Good food, close to home.' : config.title}
          eyebrow={config.eyebrow === 'Discover local. Live better.' ? 'FreshPick · Sri Lanka' : config.eyebrow}
          description={config.description === 'Discover independent brands, local products, places to eat and the people behind them.'
            ? 'Explore fresh groceries, local food brands and places to eat across Sri Lanka.' : config.description}
        />
        {coffee.length > 0 && (
          <section className="fp-home-panel fp26-guide-section" data-home-section="coffee-shops">
            <SectionHeading title="Coffee shops" href="/explore/coffee-cafes" label="All coffee shops" />
            <CoffeeCards shops={coffee} />
          </section>
        )}
        {providers.length > 0 && (
          <section className="fp-home-panel fp26-guide-section" data-home-section="independent-providers">
            <SectionHeading title="Local businesses" href="/discover" label="Browse all businesses" />
            <div className="fp-listings">
              {providers.map(v => <BusinessCard key={v.id} business={v} fallback={v.makerItems[0]?.image} />)}
            </div>
          </section>
        )}
        {journal && <section className="fp-home-panel" data-home-section="journal">
          <DiscoveryChapters title={journal.title} />
        </section>}
        {business && <section className={styles.business} data-home-section="business">
          <div>
            <h2>{business.title === 'Put your food on the map' ? 'Grow your food business' : business.title}</h2>
            <p>{business.intro || 'Create a free profile so customers can find and contact you.'}</p>
          </div>
          <Link className="fp26-action" href="/join">List your business <ArrowUpRight size={16} aria-hidden="true" /></Link>
        </section>}
        <section className={styles.more} aria-labelledby="freshpick-discovery-title">
          <h2 id="freshpick-discovery-title">What is FreshPick?</h2>
          <p>FreshPick is an independent directory of local food businesses in Sri Lanka. Businesses manage their own profiles and handle orders, bookings and payments directly.</p>
          <ol className={styles.steps}>
            {([
              [Search, 'Discover', 'Search by food or town to find local businesses.'],
              [MessageCircle, 'Contact', 'Message or call the business using the details it shares.'],
              [Utensils, 'Enjoy', 'Arrange your order or booking and pay the business directly.'],
            ] as const).map(([Icon, heading, text]) => <li key={heading}>
              <Icon aria-hidden="true" />
              <h3>{heading}</h3>
              <p>{text}</p>
            </li>)}
          </ol>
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
    </div>
  );
}
