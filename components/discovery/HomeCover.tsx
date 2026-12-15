import { collectionJsonLd } from '@/lib/searchDiscovery';
import { serializeJsonLd } from '@/lib/seo';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowUpRight, CalendarDays, Coffee, ShoppingBag, Gift, Shirt, House, Sparkles, Ticket } from 'lucide-react';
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
type CoverProps = { pathsEnabled: boolean; children: React.ReactNode; title: string; eyebrow: string; description: string };
export default function HomeCover({ pathsEnabled, children, title, eyebrow, description }: CoverProps) {
 return <>
  {pathsEnabled && <script type="application/ld+json" dangerouslySetInnerHTML={{__html:serializeJsonLd(collectionJsonLd('/',title,description,categories.map(({name,href:path})=>({name,path}))))}}/>}
  <section className={styles.cover} aria-labelledby="home-headline">
    <div className={styles.copy}>
      <p className={styles.kicker}>{eyebrow}</p>
      <h1 id="home-headline">{title}</h1>
      <p className={styles.deck}>{description}</p>
      <div className={styles.heroActions}><Link href="/explore">Explore FreshPick <ArrowUpRight size={18} aria-hidden="true"/></Link><Link href="/makers">Discover businesses <ArrowUpRight size={18} aria-hidden="true"/></Link></div>
    </div>
    <div className={styles.heroVisual} aria-label="Discover local food and experiences">
      <Link href="/food-products" className={styles.marketPhoto}><Image src="/images/editorial/fruit.webp" alt="Colourful tropical fruit in a market basket" fill sizes="(max-width:760px) 60vw, 30vw" priority/><span>Fresh finds <ArrowUpRight size={16} aria-hidden="true"/></span></Link>
      <Link href="/eat-drink" className={styles.diningPhoto}><Image src="/images/editorial/rice-and-curry.webp" alt="Sri Lankan rice and curry served on a banana leaf" fill sizes="(max-width:760px) 40vw, 20vw"/><span>Food &amp; dining <ArrowUpRight size={16} aria-hidden="true"/></span></Link>
      <Link href="/experiences" className={styles.experiencePhoto}><Image src="/images/editorial/tea.webp" alt="Sri Lankan tea and biscuits in a sunny café setting" fill sizes="(max-width:760px) 40vw, 20vw"/><span>Food &amp; experiences <ArrowUpRight size={16} aria-hidden="true"/></span></Link>
    </div>
  </section>
  <section className={styles.categorySection} aria-label="Explore by category">
    <div className={styles.categoryHeading}><h2>Explore by category</h2><Link href="/discover">All discoveries <ArrowUpRight size={16} aria-hidden="true"/></Link></div>
    <nav className={styles.categoryGrid} aria-label="Lifestyle categories">{categories.map(({name,href,icon:Icon})=><Link href={href} key={href}><Icon size={25} aria-hidden="true"/><span>{name}</span></Link>)}</nav>
    <div className={styles.searchPanel}><ExploreSearch/>{children}</div>
  </section>
 </>;
}
