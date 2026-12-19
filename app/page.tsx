import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { BusinessCard } from '@/components/discovery/BusinessCard';
import { DiscoveryChapters, SectionHeading } from '@/components/discovery/Editorial';
import HomeCover from '@/components/discovery/HomeCover';
import styles from '@/components/discovery/HomeCover.module.css';
import HomeNewsletter from '@/components/newsletter/HomeNewsletter';
import { getPageConfig } from '@/lib/sitePages';
import { publicMakerWhere } from '@/lib/makers';
import prisma from '@/lib/prisma';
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
  const providers = directory ? await prisma.supplier.findMany({
    where: publicMakerWhere,
    take: 3,
    orderBy: [{ makerHomepageFeatured: 'desc' }, { createdAt: 'desc' }, { id: 'asc' }],
    select: {
      id: true, name: true, makerHandle: true, makerTown: true, makerBio: true,
      businessType: true, businessCover: true, businessLogo: true,
      makerItems: {
        where: { published: true, moderationBlocked: false, image: { not: null } },
        orderBy: [{ name: 'asc' }, { id: 'asc' }], take: 1, select: { image: true },
      },
    },
  }).catch(error => { console.error('Homepage local businesses', error); return []; }) : [];

  return (
    <div className="fp26-home fp-discovery-home fp2-home">
      <div className="fp26-shell">
        <HomeCover
          pathsEnabled={enabled.some(s => s.id === 'paths')}
          title={['Good things are closer than you think.', 'Discover something worth experiencing.'].includes(config.title)
            ? 'Find your next local favourite.' : config.title}
          eyebrow={config.eyebrow === 'Discover local. Live better.' ? 'FreshPick · Sri Lanka' : config.eyebrow}
          description={config.description === 'Discover independent brands, local products, places to eat and the people behind them.'
            ? 'Find places to eat, independent shops and makers across Sri Lanka. Contact each business directly.' : config.description}
        />
        <details className="fp-home-options">
          <summary>More ways to explore</summary>
          <nav aria-label="More ways to explore">
            <Link href="/explore">All categories</Link>
            <Link href="/makers">Independent makers</Link>
            {enabled.some(s => s.id === 'live') && <Link href="/live">Serving today</Link>}
            {enabled.some(s => s.id === 'weekendDrops') && <Link href="/drops">Upcoming batches</Link>}
            {enabled.some(s => s.id === 'freshProducts') && <Link href="/fresh">New products</Link>}
            <Link href="/food-atlas">Sri Lankan dishes</Link>
          </nav>
        </details>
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
            <h2>{business.title === 'Put your food on the map' ? 'Run a local business?' : business.title}</h2>
            <p>{business.intro || 'Create a free profile so customers can find and contact you.'}</p>
          </div>
          <Link className="fp26-action" href="/for-businesses">List your business <ArrowUpRight size={16} aria-hidden="true" /></Link>
        </section>}
        {newsletter && <HomeNewsletter title={newsletter.title} intro={newsletter.intro} />}
      </div>
    </div>
  );
}
