import { pagePhotos } from '@/lib/pagePhotos';
import {cache} from 'react';
import {editorialIndex} from '@/lib/editorialIndex';
import {getPageConfig} from '@/lib/sitePages';
import {EditorialHeader} from '@/components/discovery/Editorial';
import {DishCards} from '@/components/discovery/Hub';
import {getPublishedDishes} from '@/lib/discoveryContent';
import {matchDishes,dishPath} from '@/lib/foodAtlas';

import {dishShortName} from '@/lib/dishPhotography';
import {serializeJsonLd} from '@/lib/seo';
import Link from 'next/link';
import EditorialPagination from '@/components/discovery/EditorialPagination';
import {editorialCategories,editorialQuery} from '@/lib/editorialListing';
export const dynamic='force-dynamic';
type Props={searchParams:Promise<{q?:string|string[];kind?:string;page?:string}>};
const load = cache(async () => Promise.all([getPageConfig('atlas'),getPublishedDishes()]));
async function listing({searchParams}:Props) {
  const params=await searchParams;
  const [config,all]=await load();
  const categories=editorialCategories(all), kind=categories.find(c=>c===params.kind)||'';
  const q=editorialQuery(params.q);
  const entries=matchDishes(q,all).filter(d=>!kind||d.category===kind);
  const index=editorialIndex('/food-atlas',config,params,entries,d=>({name:dishShortName(d.name),path:dishPath(d)}));
  return {...index,all,categories,kind,q,entries,c:config};
}
export async function generateMetadata(props:Props) {
  return (await listing(props)).metadata;
}
export default async function FoodAtlas({searchParams}:Props){
  const {all,categories,kind,q,entries,c,paging,schema}=await listing({searchParams});
  const hoppers=all.find(d=>d.slug==='hoppers');
  const strings=all.find(d=>d.slug==='string-hoppers');
  return <div className="fp26-shell fp26-directory">
  {schema&&<script type="application/ld+json" dangerouslySetInnerHTML={{__html:serializeJsonLd(schema)}}/>}
  <EditorialHeader photo={pagePhotos.foodAtlas} eyebrow={c.eyebrow} title={c.title} description={c.description}/>{!q&&!kind&&paging.page===1&&<section className="my-6 rounded-2xl border border-border p-6" aria-labelledby="knowledge-intro-title"><h2 id="knowledge-intro-title" className="font-heading text-2xl">What is the Sri Lankan Food Atlas?</h2><p className="mt-3 max-w-3xl leading-7">Explore Sri Lankan dishes, their names, categories and culinary context. Published entries include editorial references and practical information about the dishes.</p><nav className="mt-4 flex flex-wrap gap-4" aria-label="Related food knowledge"><Link className="underline" href="/guides">Practical food guides</Link><Link className="underline" href="/traditions">Food traditions</Link><Link className="underline" href="/editorial-policy">Editorial standards</Link></nav></section>}<form key={JSON.stringify([q,kind])} action="/food-atlas" role="search" className="fp26-filters fp-atlas-search"><label><span>Find a dish</span><div><input name="q" defaultValue={q} placeholder="Kottu, hoppers, string hoppers…" maxLength={100}/></div></label><label><span>Dish category</span><select name="kind" defaultValue={kind}><option value="">All dishes</option>{categories.map(c=><option key={c}>{c}</option>)}</select></label><button className="fp26-action" type="submit">Search</button></form>
  {schema && paging.page===1 && hoppers && strings && (
    <section className="my-6 rounded-2xl bg-secondary p-6" aria-labelledby="hopper-comparison">
      <h2 id="hopper-comparison" className="font-heading text-2xl">What’s the difference between hoppers and string hoppers?</h2>
      <p className="mt-2 max-w-3xl leading-7">
        <Link className="underline" href={dishPath(hoppers)}>Hoppers</Link> are bowl-shaped pancakes with a crisp rim and soft centre.
        {' '}<Link className="underline" href={dishPath(strings)}>String hoppers</Link> are nests of rice-flour noodles steamed together.
        Look for the names <em>appa</em> and <em>indi appa</em> on Sri Lankan breakfast menus.
      </p>
    </section>
  )}
  <Link className="fp26-textlink" href="/ingredients">Explore the ingredient index</Link><section className="fp26-guide-section mt-6" data-atlas-query={q} data-result-count={entries.length}><EditorialPagination path="/food-atlas" filters={{q,kind}} {...paging} label="dishes" publishedTotal={all.length}/>{entries.length?<DishCards entries={paging.entries}/>:<div className="fp26-empty"><div><h2>No matching dishes yet.</h2><p>Try a different name or browse the Atlas.</p></div><Link href="/food-atlas" className="fp26-textlink">See all dishes</Link></div>}<EditorialPagination position="Bottom" path="/food-atlas" filters={{q,kind}} {...paging} label="dishes" publishedTotal={all.length}/></section></div>}
