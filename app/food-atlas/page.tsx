import {getPageConfig} from '@/lib/sitePages';
import {EditorialHeader} from '@/components/discovery/Editorial';
import {DishCards} from '@/components/discovery/Hub';
import {getPublishedDishes} from '@/lib/discoveryContent';
import {matchDishes} from '@/lib/foodAtlas';
import {collectionJsonLd} from '@/lib/searchDiscovery';
import {dishShortName} from '@/lib/dishPhotography';
import {directoryMetadata,serializeJsonLd} from '@/lib/seo';
import Link from 'next/link';
import EditorialPagination from '@/components/discovery/EditorialPagination';
import {editorialPage,editorialCategories,editorialQuery} from '@/lib/editorialListing';
export const dynamic='force-dynamic';
type Props={searchParams:Promise<{q?:string|string[];kind?:string;page?:string}>};
export async function generateMetadata({searchParams}:Props){const c=await getPageConfig('atlas');return directoryMetadata('/food-atlas',c.seoTitle,c.seoDescription,await searchParams);}
export default async function FoodAtlas({searchParams}:Props){const params=await searchParams;const q=editorialQuery(params.q);const all=await getPublishedDishes(),categories=editorialCategories(all),kind=categories.find(c=>c===params.kind)||'',entries=matchDishes(q,all).filter(d=>!kind||d.category===kind),paging=editorialPage(entries,params.page);
const c=await getPageConfig('atlas');return <div className="fp26-shell fp26-directory">{!params.q&&!kind&&paging.page===1&&<script type="application/ld+json" dangerouslySetInnerHTML={{__html:serializeJsonLd(collectionJsonLd("/food-atlas",c.title,c.description,entries.map(d=>({name:dishShortName(d.name),path:"/food-atlas/"+d.slug}))))}}/>}<EditorialHeader eyebrow={c.eyebrow} title={c.title} description={c.description}/><form key={JSON.stringify([q,kind])} action="/food-atlas" role="search" className="fp26-filters fp-atlas-search"><label><span>Find a dish</span><div><input name="q" defaultValue={q} placeholder="Kottu, hoppers, string hoppers…" maxLength={100}/></div></label><label><span>Dish category</span><select name="kind" defaultValue={kind}><option value="">All dishes</option>{categories.map(c=><option key={c}>{c}</option>)}</select></label><button className="fp26-action" type="submit">Search</button></form><section className="fp26-guide-section mt-6" data-atlas-query={q} data-result-count={entries.length}><EditorialPagination path="/food-atlas" filters={{q,kind}} {...paging} label="dishes" publishedTotal={all.length}/>{entries.length?<DishCards entries={paging.entries}/>:<div className="fp26-empty"><div><h2>No matching dishes yet.</h2><p>Try a different name or browse the Atlas.</p></div><Link href="/food-atlas" className="fp26-textlink">See all dishes</Link></div>}<EditorialPagination path="/food-atlas" filters={{q,kind}} {...paging} label="dishes" publishedTotal={all.length}/></section></div>}
