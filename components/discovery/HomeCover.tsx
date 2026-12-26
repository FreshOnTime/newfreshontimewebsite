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
  ['Fresh produce', '/explore/produce', 'grocer'],
  ['Bakeries', '/explore/bakeries', 'loaves'],
  ['Dining', '/eat-drink', 'dining'],
  ['Coffee & cafés', '/explore/coffee-cafes', 'cafe'],
  ['Food brands', '/explore/food-brands', 'pantry'],
  ['Food trucks', '/explore/mobile-food', 'truck'],
  ['Food events', '/experiences', 'gathering'],
].map(([name, href, image]) => ({name, href, image}));
type CoverProps = { pathsEnabled: boolean; title: string; eyebrow: string; description: string };
export default function HomeCover({ pathsEnabled, title, eyebrow, description }: CoverProps) {
 return <>
  {pathsEnabled && <script type="application/ld+json" dangerouslySetInnerHTML={{__html:serializeJsonLd(collectionJsonLd('/',title,description,categories.map(({name,href:path})=>({name,path}))))}}/>}
  <section className={styles.cover} aria-labelledby="home-headline">
    <div className={styles.copy}>
      <p className={styles.kicker}>{eyebrow}</p>
      <h1 id="home-headline">{title}</h1>
      <p className={styles.deck}>{description}</p>
      <ExploreSearch/>
      <QuickDiscoveryLinks/>
    </div>
    <Link href="/eat-drink" className={styles.art}>
      <Image src="/images/editorial/egg-hopper.webp" alt="Sri Lankan egg hopper with chilli sambol and a glass of tea" fill sizes="(max-width:760px) 100vw, 76vw" quality={60} preload fetchPriority="high"/>
      <span>Explore food &amp; dining <ArrowUpRight size={18} aria-hidden="true"/></span>
    </Link>
  </section>
  {pathsEnabled && <section className={styles.categorySection} aria-label="Explore by category">
    <div className={styles.categoryHeading}><h2>Explore by category</h2><Link href="/discover">All filters <ArrowUpRight size={16} aria-hidden="true"/></Link></div>
    <nav className={styles.categoryGrid} aria-label="Food categories">{categories.map(({name,href,image})=><Link href={href} key={href} data-track="category_selected" data-track-value={href.split('/').pop()}><Image src={`/images/editorial/${image}.webp`} alt="" width={640} height={480} sizes="(max-width:760px) 46vw, 25vw"/><span>{name}</span></Link>)}</nav>
  </section>}
 </>;
}
