import { collectionJsonLd } from '@/lib/searchDiscovery';
import { serializeJsonLd } from '@/lib/seo';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowUpRight, CalendarDays, Coffee, ShoppingBag, Gift, Shirt, House, Sparkles, Ticket } from 'lucide-react';
import ExploreSearch from './ExploreSearch';
import styles from './FreshHome.module.css';

const categories=[
 {name:'Food & dining',href:'/eat-drink',icon:Coffee},
 {name:'Shopping',href:'/explore/retailer',icon:ShoppingBag},
 {name:'Fashion',href:'/explore/fashion',icon:Shirt},
 {name:'Beauty & wellness',href:'/explore/beauty-wellness',icon:Sparkles},
 {name:'Gifts',href:'/explore/gift-business',icon:Gift},
 {name:'Home & living',href:'/explore/home-living',icon:House},
 {name:'Events',href:'/experiences',icon:CalendarDays},
 {name:'Experiences',href:'/explore/experience',icon:Ticket},
];
type CoverProps = { pathsEnabled: boolean; children: React.ReactNode; title: string; eyebrow: string; description: string };
export default function HomeCover({ pathsEnabled, children, title, eyebrow, description }: CoverProps) {
 return <>
  {pathsEnabled && <script type="application/ld+json" dangerouslySetInnerHTML={{__html:serializeJsonLd(collectionJsonLd('/',title,description,categories.map(({name,href:path})=>({name,path}))))}}/>}
  <section className={styles.hero} aria-labelledby="home-headline">
    <div className={styles.heroCopy}>
      <p className={styles.eyebrow}>{eyebrow}</p>
      <h1 id="home-headline">{title}</h1>
      <p className={styles.deck}>{description}</p>
      <div className={styles.searchWrap}><ExploreSearch/></div>
      <div className={styles.shortcuts}>{children}</div>
    </div>
    <div className={styles.heroPhoto}>
      <Image src="/images/editorial/tea.webp" alt="Sri Lankan tea and biscuits in a sunny café setting" fill sizes="(max-width:760px) 100vw, 48vw" priority/>
      <Link href="/eat-drink" className={styles.photoLink}>Find places to eat <ArrowUpRight size={16} aria-hidden="true"/></Link>
    </div>
  </section>
  <section className={styles.categories} aria-label="Explore by category">
    <div className={styles.categoryHeader}><h2>Explore by category</h2><Link href="/discover">All discoveries <ArrowUpRight size={16} aria-hidden="true"/></Link></div>
    <nav className={styles.categoryList} aria-label="Lifestyle categories">{categories.map(({name,href,icon:Icon})=><Link href={href} key={href}><Icon size={23} strokeWidth={1.7} aria-hidden="true"/><span>{name}</span></Link>)}</nav>
  </section>
 </>;
}
