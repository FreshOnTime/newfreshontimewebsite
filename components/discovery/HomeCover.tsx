import { discoveryLocale } from '@/lib/discoveryLocale';
import LanguagePicker from '@/components/discovery/LanguagePicker';
import { QuickDiscoveryLinks } from './StartHere';
import { collectionJsonLd } from '@/lib/searchDiscovery';
import { serializeJsonLd } from '@/lib/seo';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowUpRight, CalendarDays, Truck, ShoppingBag, Gift, Shirt, House, Sparkles, Ticket } from 'lucide-react';
import ExploreSearch from './ExploreSearch';
import styles from './HomeCover.module.css';

const categories=[
 {name:'Food trucks',href:'/explore/mobile-food',icon:Truck},
 {name:'Products',href:'/food-products',icon:ShoppingBag},
 {name:'Fashion',href:'/explore/fashion',icon:Shirt},
 {name:'Beauty & wellness',href:'/explore/beauty-wellness',icon:Sparkles},
 {name:'Gifts',href:'/explore/gift-business',icon:Gift},
 {name:'Home & living',href:'/explore/home-living',icon:House},
 {name:'Events',href:'/experiences',icon:CalendarDays},
 {name:'Experiences',href:'/explore/experience',icon:Ticket},
];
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
      <Image src="/images/editorial/rice-and-curry.webp" alt="Sri Lankan rice and curry" fill sizes="(max-width:760px) 100vw, 46vw" priority/>
      <span>Explore food &amp; dining <ArrowUpRight size={18} aria-hidden="true"/></span>
    </Link>
  </section>
  {pathsEnabled && <section className={styles.categorySection} aria-label="Explore by category">
    <div className={styles.categoryHeading}><h2>Explore by category</h2><Link href="/discover">All filters <ArrowUpRight size={16} aria-hidden="true"/></Link></div>
    <nav className={styles.categoryGrid} aria-label="Lifestyle categories">{categories.map(({name,href,icon:Icon})=><Link href={href} key={href}><Icon size={25} aria-hidden="true"/><span>{name}</span></Link>)}</nav>
  </section>}
 </>;
}
