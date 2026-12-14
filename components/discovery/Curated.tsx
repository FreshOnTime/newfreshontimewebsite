import Link from 'next/link';
import Image from 'next/image';
import {ArrowUpRight,ArrowRight,MapPin,Coffee,Croissant,Fish,Gift} from 'lucide-react';
import {editorialMatches,type EditorialGroup} from '@/lib/editorialDiscoveries';
import { breakfastStops, breakfastStopHref, breakfastDirections } from '@/lib/breakfastTrail';
import {SectionHeading} from './Editorial';
import {DepartmentMenu} from './DepartmentMenu';
import {DiscoveryCardMedia} from './PremiumBusinessCard';

export function EditorialPicks({group,q='',area='',limit,type,feature=false,heading}:{group:EditorialGroup;q?:string;area?:string;limit?:number;type?:string;feature?:boolean;heading?:string}){
 const matches=editorialMatches(group,q,area,type),entries=limit===undefined?matches:matches.slice(0,limit);
 if(!entries.length)return null;
 return <section className="fp26-guide-section fp-curated-picks">
   <SectionHeading title={heading||(group==='dining'?'Colombo dining discoveries':group==='makers'?'Independent food brands to explore':'Gift ideas from local businesses')}/>
   <p className="fp26-meta mb-4">
     Independent editorial picks. Not FreshPick partners or customer reviews. Confirm menus and availability directly.
     {entries.length < matches.length && ' Showing ' + entries.length + ' of ' + matches.length + '.'}
   </p>
   <div className={feature?"fp-curated-feature":"fp-curated-standard"}>
     {feature&&<Link href="/stories/a-table-for-two" className="fp-curated-lead"><div className="fp-curated-lead-photo"><Image src="/images/categories/cooked-food.webp" alt="Prepared food, editorial illustration" fill priority sizes="(max-width:760px) 100vw,40vw"/></div><div><p className="fp26-label">The weekend edit</p><h3>Make time for a good meal.</h3><p>Read our guide to choosing a table, then explore places through their own websites.</p><span className="fp26-textlink">Read the dining guide <ArrowUpRight size={16}/></span></div></Link>}
     <div className="fp-curated-list">
       {entries.map(p => {
         const stop = breakfastStops.find(item => item.id === p.id);
         const Icon = p.id === 'dept-coffee' ? Coffee : p.id === 'cafe-kumbuk' ? Croissant : p.id === 'ministry-crab' ? Fish : Gift;
         return <article key={p.id} className="fp-curated-entry fp-premium-card" data-source="editorial">
           <DiscoveryCardMedia name={p.name} shape={group==='makers'?'square':'landscape'}/>
           <p className="fp26-label flex items-center gap-2">
             <Icon size={20} aria-hidden="true"/>{p.category}
           </p>
           <h3>{p.name}</h3>
           <p className="fp26-location"><MapPin size={14} aria-hidden="true"/>{p.area}</p>
           <p className="line-clamp-2">{p.description}</p><span className="fp-source-pill">Editorial listing</span>
           {stop && <Link className="mb-3 inline-flex min-h-11 items-center gap-2 text-sm font-semibold underline underline-offset-4" href={breakfastStopHref(stop.id)}>
             Try {stop.dish} on the breakfast trail
           </Link>}
           <div className="mt-auto flex flex-wrap items-center gap-x-5">
             <a href={p.url} target="_blank" rel="noopener noreferrer" className="fp26-textlink" aria-label={'Official website for '+p.name}>
               Official website <ArrowUpRight size={16} aria-hidden="true"/>
             </a>
             {stop && <a href={breakfastDirections(stop)} className="fp26-textlink" aria-label={'Directions to '+p.name}>
               Directions <ArrowUpRight size={16} aria-hidden="true"/>
             </a>}
           </div>
         </article>;
       })}
     </div>
   </div>
 </section>;
}
const occasions=[
 {title:'Coffee & cafés',desc:'Find a place for your next cup.',href:'/explore/coffee-cafes',image:'/images/categories/beverages.webp',alt:'Illustrative café refreshments'},
 {title:'Date night',desc:'A practical guide to choosing a table for two.',href:'/stories/a-table-for-two',image:'/images/categories/cooked-food.webp',alt:'Prepared food, editorial illustration'},
 {title:'Family & group meals',desc:'Explore restaurants and ask about group seating.',href:'/explore/restaurants',image:'/images/categories/cooked-food.webp',alt:'Illustrative prepared food'},
 {title:'Bakeries & sweet treats',desc:'Explore bakeries and their offerings.',href:'/explore/bakeries',image:'/images/categories/bakery.webp',alt:'Assorted artisan bread'},
] as const;
export function OccasionShelf({title='Explore by occasion'}:{title?:string}={}){return <section className="fp26-guide-section fp-occasion-section"><SectionHeading title={title} href="/eat-drink" label="Browse dining"/><div className="fp-occasion-grid">{occasions.map(({title,desc,href,image,alt})=><Link key={title} href={href} className="fp-occasion"><div className="fp-occasion-photo"><Image src={image} alt={alt} fill sizes="(max-width:760px) 46vw, 24vw"/></div><div className="fp-occasion-copy"><h3>{title}</h3><p>{desc}</p><ArrowRight size={17} aria-hidden="true"/></div></Link>)}</div></section>}
export function ConnectShelf({title='Explore the world of food'}:{title?:string}={}){return <DepartmentMenu title={title}/>}
export function GiftCollectionLink({title='Thoughtful food gifts'}:{title?:string}={}){return <section className="fp26-guide-section fp-gift-collection"><div><p className="fp26-label">A curated collection</p><h2>{title}</h2><p>Discover chocolate, tea and hamper suppliers for personal and corporate occasions. Contact the supplier directly; FreshPick does not assemble gifts or take orders.</p></div><Link className="fp26-action" href="/gifting">Browse gift suppliers <ArrowUpRight size={16}/></Link></section>}
