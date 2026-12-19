import { discoveryLocale } from '@/lib/discoveryLocale';
import LanguagePicker from '@/components/discovery/LanguagePicker';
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
export default async function HomeCover({ pathsEnabled, title, eyebrow, description }: CoverProps) {
 const {lang}=await discoveryLocale();
 return <>
  {pathsEnabled && <script type="application/ld+json" dangerouslySetInnerHTML={{__html:serializeJsonLd(collectionJsonLd('/',title,description,categories.map(({name,href:path})=>({name,path}))))}}/>}
  <section className={styles.cover} aria-labelledby="home-headline">
    <div className={styles.copy}>
      <p className={styles.kicker}>{eyebrow}</p>
      <h1 id="home-headline">{title}</h1>
      <p className={styles.deck}>{description}</p>
      <ExploreSearch lang={lang}/>
      <LanguagePicker lang={lang}/>
      <QuickDiscoveryLinks/>
    </div>
    <Link href="/eat-drink" className={styles.art}>
      <Image src="/images/editorial/salad.webp" alt="Roasted carrots with fresh herbs and a yogurt dressing" fill sizes="(max-width:760px) 100vw, 46vw" priority/>
      <span>Explore food &amp; dining <ArrowUpRight size={18} aria-hidden="true"/></span>
    </Link>
  </section>
  {pathsEnabled && <section className={styles.categorySection} aria-label="Explore by category">
    <div className={styles.categoryHeading}><h2>Explore by category</h2><Link href="/discover">All filters <ArrowUpRight size={16} aria-hidden="true"/></Link></div>
    <nav className={styles.categoryGrid} aria-label="Food categories">{categories.map(({name,href,image})=><Link href={href} key={href}><Image src={`/images/editorial/${image}.webp`} alt="" width={180} height={180} sizes="(max-width:760px) 23vw, 124px"/><span>{name}</span></Link>)}</nav>
  </section>}
 </>;
}
