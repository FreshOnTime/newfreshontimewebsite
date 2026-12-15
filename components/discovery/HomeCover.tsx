import { collectionJsonLd } from '@/lib/searchDiscovery';
import { serializeJsonLd } from '@/lib/seo';
import { discoveryPaths } from './discoveryPaths';
import Link from 'next/link';
import {ArrowUpRight,Coffee,Store,ShoppingBag,Gift} from 'lucide-react';
import ExploreSearch from './ExploreSearch';
import styles from './HomeCover.module.css';

type CoverProps = { pathsEnabled: boolean; children: React.ReactNode; title: string; eyebrow: string; description: string };

export default function HomeCover({ pathsEnabled, children, title, eyebrow, description }: CoverProps) {
  return (
    <>
      {pathsEnabled && <script type="application/ld+json" dangerouslySetInnerHTML={{
        __html: serializeJsonLd(collectionJsonLd('/', title, description,
          discoveryPaths.map(({title: name, href: path}) => ({ name, path })))),
      }} />}
      <section className={styles.cover} aria-labelledby="home-headline"><div className={styles.copy}>
        <p className={styles.kicker}>{eyebrow}</p>
        <h1 id="home-headline">
          {title}
        </h1>
        <p className={styles.deck}>{description}</p>
        <div className={styles.heroActions}><Link href="/explore">Explore FreshPick <ArrowUpRight size={18}/></Link><Link href="/join">List your business <ArrowUpRight size={18}/></Link></div><ExploreSearch />
        {children}
      </div><div className={styles.lifestyleArt}><Link href="/explore/makers"><Store size={32} aria-hidden="true"/><span>Independent makers</span><ArrowUpRight size={18}/></Link><Link href="/food-products"><ShoppingBag size={32} aria-hidden="true"/><span>Discover products</span><ArrowUpRight size={18}/></Link><Link href="/eat-drink"><Coffee size={32} aria-hidden="true"/><span>Food &amp; drink</span><ArrowUpRight size={18}/></Link><Link href="/gifting"><Gift size={32} aria-hidden="true"/><span>Gifts &amp; occasions</span><ArrowUpRight size={18}/></Link></div></section>
    </>
  );
}
