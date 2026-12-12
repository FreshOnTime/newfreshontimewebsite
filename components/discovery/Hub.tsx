import Image from 'next/image';
import Link from 'next/link';
import {ArrowUpRight} from 'lucide-react';
import {getPublishedDishes,getUpcomingEvents,readPublishedContent,contentPath,formatEventDate} from '@/lib/discoveryContent';
import {dishPath,type AtlasDish} from '@/lib/foodAtlas';
import {SectionHeading} from './Editorial';
import {dishShortName} from '@/lib/dishPhotography';
import { discoveryPaths } from './discoveryPaths';
import styles from './HomeCover.module.css';

export function HubPaths({title='Find your next favourite'}:{title?:string}={}) {
 return <section className={styles.explore} aria-labelledby="explore-title">
   <div className={styles.heading}>
     <h2 id="explore-title">{title}</h2>
     <Link href="/explore">All categories <ArrowUpRight size={17} aria-hidden="true"/></Link>
   </div>
   <div className={styles.grid}>
     {discoveryPaths.map(({title,href,photo})=>(
       <Link key={href} className="fp-hub-path" href={href}>
         <Image src={photo} alt="" fill sizes="(max-width: 540px) 46vw, (max-width: 1100px) 30vw, 16vw"/>
         <span>{title}<ArrowUpRight size={17} aria-hidden="true"/></span>
       </Link>
     ))}
   </div>
 </section>
}
export function DishCards({entries}:{entries:readonly AtlasDish[]}){return <div className="fp-atlas-grid fp-dish-black-grid">{entries.map(d=><Link className="fp-atlas-card fp-dish-editorial-card fp-dish-black-card fp-dish-text-card" href={dishPath(d)} data-editorial-entry={d.slug} key={d.slug}><div className="fp-dish-black-copy"><p className="fp26-label">{d.category}</p><h3>{dishShortName(d.name)}</h3><p>{d.intro}</p>{d.try.length>0&&<div className="fp-dish-variants">{d.try.slice(0,3).map(v=><span key={v}>{v}</span>)}</div>}<span className="fp26-textlink">Explore dish <ArrowUpRight size={15} aria-hidden="true"/></span></div></Link>)}</div>}
export async function AtlasShelf({title='Know your food'}:{title?:string}={}){const dishes=(await getPublishedDishes().catch(error=>{console.error('Atlas unavailable',error);return []}));if(!dishes.length)return null;return <section className="fp26-guide-section"><SectionHeading title={title} href="/food-atlas" label="Food Atlas"/><p className="fp26-meta mb-4">Learn about Sri Lankan dishes and find related food discoveries.</p><DishCards entries={dishes.slice(0,3)}/><Link href="/food-atlas" className="fp26-textlink mt-4">Browse all {dishes.length} published dishes</Link></section>}
export function ReturnShelf({title='Save something for later.'}:{title?:string}={}){return <section className="fp26-guide-section fp-return-shelf"><div><p className="fp26-label">Your own food collection</p><h2>{title}</h2><p>Keep a list of dishes, businesses, products and stories you want to revisit. Sign in to keep saved picks across devices, or save locally as a guest.</p></div><Link className="fp26-action" href="/saved">Your saved picks <ArrowUpRight size={16}/></Link></section>}

export async function CultureShelf({title='Food, culture & what’s on'}:{title?:string}={}){
 const [traditions,events]=await Promise.all([readPublishedContent('tradition').catch(error=>{console.error('Traditions unavailable',error);return []}),getUpcomingEvents().catch(error=>{console.error('Events unavailable',error);return []})]);
 if(!traditions.length&&!events.length)return null;
 return <section className="fp26-guide-section"><SectionHeading title={title}/><div className="fp-atlas-grid">{traditions.slice(0,2).map(t=><Link className="fp-atlas-card" href={contentPath(t.kind,t.slug)} key={t.slug}><p className="fp26-label">Food tradition / {t.category}</p><h3>{t.title}</h3><p>{t.summary}</p><span className="fp26-textlink">Read the story</span></Link>)}<Link className="fp-atlas-card" href="/experiences"><p className="fp26-label">Food calendar</p><h3>{events.length?'Upcoming food events':'Discover food experiences'}</h3><p>{events[0]?events[0].title+' · '+(events[0].startsAt?formatEventDate(events[0].startsAt):''): 'Find inspiration for tastings, workshops and food outings. Check back for verified event listings.'}</p><span className="fp26-textlink">Explore events</span></Link></div><Link href="/traditions" className="fp26-textlink mt-4">Browse all {traditions.length} published traditions <ArrowUpRight size={16}/></Link></section>
}
