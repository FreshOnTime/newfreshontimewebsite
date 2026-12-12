import { collectionJsonLd } from '@/lib/searchDiscovery';
import { serializeJsonLd } from '@/lib/seo';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import DiscoveryHeroCarousel from './DiscoveryHeroCarousel';
import ExploreSearch from './ExploreSearch';
import styles from './HomeCover.module.css';

const features = [
  ['Places to eat', '/eat-drink', 'restaurant-kitchen'],
  ['Local makers', '/makers', 'hands-at-work'],
  ['Food Atlas', '/food-atlas', 'recipe-ingredients'],
  ['Food gifts', '/gifting', 'kitchen-basket'],
];

type CoverProps = { children: React.ReactNode; title: string; eyebrow: string; description: string };

export default function HomeCover({ children, title, eyebrow, description }: CoverProps) {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{
        __html: serializeJsonLd(collectionJsonLd('/', title, description,
          features.map(([name, path]) => ({ name, path })))),
      }} />
      <DiscoveryHeroCarousel>
        <p className={styles.kicker}>{eyebrow}</p>
        <h1 id="home-headline">
          {title === 'Discover food in Sri Lanka.' ? <>Discover food<br />in <em>Sri Lanka.</em></> : title}
        </h1>
        <p className={styles.deck}>{description}</p>
        <ExploreSearch />
        {children}
      </DiscoveryHeroCarousel>
      <section className={styles.explore} aria-labelledby="explore-title">
        <div className={styles.heading}>
          <h2 id="explore-title">Explore FreshPick</h2>
          <Link href="/discover">Explore all <ArrowUpRight size={17} /></Link>
        </div>
        <div className={styles.grid}>
          {features.map(([label, href, photo]) => (
            <Link key={href} href={href}>
              <Image src={'/images/editorial/' + photo + '.webp'} alt="" fill sizes="(max-width: 720px) 48vw, 24vw" />
              <span>{label}<ArrowUpRight size={20} /></span>
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}
