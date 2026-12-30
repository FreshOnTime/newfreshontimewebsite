import { QuickDiscoveryLinks } from './StartHere';
import { collectionJsonLd } from '@/lib/searchDiscovery';
import { serializeJsonLd } from '@/lib/seo';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowUpRight } from 'lucide-react';
import ExploreSearch from './ExploreSearch';
import styles from './HomeCover.module.css';

const categories = [
  ['Groceries', '/explore/groceries', 'market'],
  ['Fresh produce', '/explore/produce', 'kitchen-basket'],
  ['Bakeries', '/explore/bakeries', 'loaves'],
  ['Dining', '/eat-drink', 'dining'],
  ['Coffee shops', '/explore/coffee-cafes', 'cafe'],
  ['Food brands', '/explore/food-brands', 'pantry'],
  ['Food trucks', '/explore/mobile-food', 'truck'],
  ['Food events', '/experiences', 'gathering'],
].map(([name, href, image]) => ({name, href, image}));
type CoverProps = { pathsEnabled: boolean; title: string; eyebrow: string; description: string };
export default function HomeCover({ pathsEnabled, title, eyebrow, description }: CoverProps) {
 return <>
  {pathsEnabled && <script type="application/ld+json" dangerouslySetInnerHTML={{__html:serializeJsonLd(collectionJsonLd('/',title,description,categories.map(({name,href:path})=>({name,path}))))}}/>}
  <section className={styles.cover} aria-labelledby="home-headline">
    <div className={styles.photo}>
      <Image src="/images/editorial/market-crates.webp" alt="Wooden market crates filled with carrots, beetroot, radishes and leafy greens" fill sizes="100vw" quality={75} preload fetchPriority="high"/>
    </div>
    <div className={styles.copy}>
      <p className={styles.kicker}>{eyebrow}</p>
      <h1 id="home-headline">{title}</h1>
      <p className={styles.deck}>{description}</p>
      <ExploreSearch/>
      <div className={styles.actions}>
        <Link href="/eat-drink">Explore food &amp; dining <ArrowUpRight size={17} aria-hidden="true"/></Link>
        <QuickDiscoveryLinks/>
      </div>
    </div>
  </section>
  {pathsEnabled && <section className={styles.categorySection} aria-label="Explore by category">
    <h2 className="sr-only">Explore by category</h2>
    <Link className={styles.allFilters} href="/discover">All filters</Link>
    <nav className={styles.categoryGrid} aria-label="Food categories">{categories.map(({name,href,image})=><Link href={href} key={href} data-track="category_selected" data-track-value={href.split('/').pop()}><Image src={`/images/editorial/${image}.webp`} alt="" width={420} height={560} sizes="(max-width:600px) 50vw, (max-width:1099px) 25vw, 380px"/><span>{name}</span></Link>)}</nav>
  </section>}
 </>;
}
