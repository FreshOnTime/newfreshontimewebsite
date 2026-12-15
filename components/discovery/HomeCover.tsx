import { collectionJsonLd } from '@/lib/searchDiscovery';
import { serializeJsonLd } from '@/lib/seo';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowUpRight, CalendarDays, Coffee, ShoppingBag, Gift, Shirt, House, Sparkles, Ticket } from 'lucide-react';
import {MakerPhoto} from '@/components/makers/MakerPhoto';
import ExploreSearch from './ExploreSearch';
import styles from './HomeCover.module.css';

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
type CoverProps = { pathsEnabled: boolean; children: React.ReactNode; title: string; eyebrow: string; description: string; featured?:{image:string;name:string;href:string} };
export default function HomeCover({ pathsEnabled, children, title, eyebrow, description,featured }: CoverProps) {
 return <>
  {pathsEnabled && <script type="application/ld+json" dangerouslySetInnerHTML={{__html:serializeJsonLd(collectionJsonLd('/',title,description,categories.map(({name,href:path})=>({name,path}))))}}/>}
  <section className={styles.cover} aria-labelledby="home-headline">
    <div className={styles.copy}>
      <p className={styles.kicker}>{eyebrow}</p>
      <h1 id="home-headline">{title}</h1>
      <p className={styles.deck}>{description}</p>
      <div className={styles.heroActions}><Link href="/explore">Explore FreshPick <ArrowUpRight size={18} aria-hidden="true"/></Link><Link href="/makers">Discover businesses <ArrowUpRight size={18} aria-hidden="true"/></Link></div>
    </div>
    <div className={styles.heroVisual}>
      {featured ? <Link href={featured.href} className={styles.heroPhoto}><MakerPhoto image={featured.image} name={featured.name}/><span>{featured.name}<ArrowUpRight size={18} aria-hidden="true"/></span></Link>:<div className={styles.heroEditorial}><Image src="/images/editorial/tea.webp" alt="" fill sizes="(max-width:760px) 100vw, 45vw" priority/><span>Discover local.<br/>Live better.</span></div>}
    </div>
  </section>
  <section className={styles.categorySection} aria-label="Explore by category">
    <div className={styles.categoryHeading}><h2>Explore by category</h2><Link href="/discover">All discoveries <ArrowUpRight size={16} aria-hidden="true"/></Link></div>
    <nav className={styles.categoryGrid} aria-label="Lifestyle categories">{categories.map(({name,href,icon:Icon})=><Link href={href} key={href}><Icon size={25} aria-hidden="true"/><span>{name}</span></Link>)}</nav>
    <div className={styles.searchPanel}><ExploreSearch/>{children}</div>
  </section>
 </>;
}
