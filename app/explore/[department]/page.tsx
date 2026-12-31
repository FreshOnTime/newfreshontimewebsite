import {notFound} from 'next/navigation';
import CoffeeShops from '@/components/coffee/CoffeeShops';
import {DiscoveryDirectory,type DirectoryParams} from '@/components/discovery/Directory';
import {getDepartment,departmentPath,foodDepartments} from '@/lib/foodDepartments';
import {getPageConfig} from '@/lib/sitePages';
import {departmentPageKey} from '@/lib/sitePageConfig';
import {directoryMetadata,serializeJsonLd,breadcrumbJsonLd} from '@/lib/seo';
import {collectionJsonLd,departmentAnswers} from '@/lib/searchDiscovery';
import Link from 'next/link';
import TownLinks from '@/components/discovery/TownLinks';
import {townLinks} from '@/lib/townPages';
import GrocerySources from '@/components/discovery/GrocerySources';
import GroceryGuideLinks from '@/components/discovery/GroceryGuideLinks';
type Props={params:Promise<{department:string}>;searchParams:Promise<DirectoryParams&{orders?:string;bookings?:string}>};
const text=(value:unknown)=>typeof value==='string'?value.trim().slice(0,100):'';
export const dynamic='force-dynamic';
export async function generateMetadata({params,searchParams}:Props){
 const d=getDepartment((await params).department);if(!d)return {robots:{index:false}};
 const q=await searchParams;const c=await getPageConfig(departmentPageKey(d.slug));
 // Filtered coffee shop results are not separate pages for search engines.
 return directoryMetadata(departmentPath(d.slug),c.seoTitle,c.seoDescription,{q:q.q,area:q.area,town:q.town,specialty:q.specialty,page:q.page,with:q.with,scope:d.slug==='coffee-cafes'?text(q.orders)+text(q.bookings):undefined});
}
export default async function Page({params,searchParams}:Props){
 const d=getDepartment((await params).department);if(!d)notFound();const c=await getPageConfig(departmentPageKey(d.slug));
 const q=await searchParams;const path=departmentPath(d.slug);const answer=departmentAnswers[d.slug];const meta=directoryMetadata(path,c.seoTitle,c.seoDescription,{q:q.q,area:q.area,town:q.town,specialty:q.specialty,page:q.page,with:q.with});const primary=meta.alternates?.canonical===undefined?false:!meta.robots&&(!q.page||q.page==='1');
 const towns=primary?await townLinks(t=>t.department===d.slug):[];
 // The default heading says which country, like the page title. A heading set by an editor is kept.
 const heading=c.title===d.title?d.title+' in Sri Lanka':c.title;
 return <>{d.slug==='coffee-cafes'
   ?<CoffeeShops title={heading} description={c.description} eyebrow={c.eyebrow} filters={{q:text(q.q),town:text(q.town)||text(q.area),orders:q.orders==='1',bookings:q.bookings==='1'}}/>
   :<DiscoveryDirectory mode={d.mode} params={q} path={path} title={heading} description={c.description} eyebrow={c.eyebrow} photo={d.image||undefined} department={d}/>}{towns.length>0&&<div className="fp26-shell"><TownLinks id="by-town" title={d.title+' by town'} towns={towns}/></div>}{primary&&answer&&<section className="fp26-shell fp-search-answer"><script type="application/ld+json" dangerouslySetInnerHTML={{__html:serializeJsonLd(collectionJsonLd(path,c.title,c.description))}}/><script type="application/ld+json" dangerouslySetInnerHTML={{__html:serializeJsonLd(breadcrumbJsonLd([{name:'Explore',path:'/explore'},{name:d.title,path}]))}}/><h2>{answer.question}</h2><p>{answer.answer}</p><nav aria-label="Related food discovery" className="fp26-directory-tools">{answer.links.map(l=><Link key={l.path} href={l.path}>{l.name}</Link>)}</nav></section>}{primary&&['groceries','produce','farms'].includes(d.slug)&&<div className="fp26-shell"><GrocerySources topic={d.slug}/><GroceryGuideLinks topic={d.slug}/></div>}</>;
}
export function generateStaticParams(){return foodDepartments.map(d=>({department:d.slug}));}
