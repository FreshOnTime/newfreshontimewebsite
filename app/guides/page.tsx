import { pagePhotos } from '@/lib/pagePhotos';
import {cache} from 'react';
import {editorialIndex} from '@/lib/editorialIndex';
import Link from 'next/link';
import EditorialPagination from '@/components/discovery/EditorialPagination';
import {editorialCategories,editorialQuery} from '@/lib/editorialListing';
import AreaSuggestions from '@/components/discovery/AreaSuggestions';
import {nationwideArea} from '@/lib/foodDepartments';
import {EditorialHeader} from '@/components/discovery/Editorial';
import {GuideCards} from '@/components/discovery/DiscoveryGuides';
import {matchGuides} from '@/lib/guideSearch';
import {readPublishedContent,contentPath} from '@/lib/discoveryContent';
import {serializeJsonLd} from '@/lib/seo';
import {getPageConfig} from '@/lib/sitePages';
export const dynamic='force-dynamic';
type Props={searchParams:Promise<{q?:string;kind?:string;area?:string;page?:string}>};
const load = cache(async () => Promise.all([getPageConfig('guides'),readPublishedContent('guide')]));
async function listing({searchParams}:Props) {
  const params=await searchParams;
  const [config,all]=await load();
  const categories=editorialCategories(all), kind=categories.find(c=>c===params.kind)||'';
  const q=editorialQuery(params.q), area=nationwideArea(params.area);
  const entries=matchGuides(all,q,area,kind);
  const index=editorialIndex('/guides',config,params,entries,g=>({name:g.title,path:contentPath(g.kind,g.slug)}));
  return {...index,all,categories,kind,q,entries,area,config};
}
export async function generateMetadata(props:Props) {
  return (await listing(props)).metadata;
}
export default async function Guides({searchParams}:Props){
  const {all,categories,kind,q,entries,area,config,paging,schema}=await listing({searchParams});
  return <div className="fp26-shell fp26-directory fp-charcoal-discovery">
  {schema&&<script type="application/ld+json" dangerouslySetInnerHTML={{__html:serializeJsonLd(schema)}}/>}
  <EditorialHeader photo={pagePhotos.guides} eyebrow={config.eyebrow} title={config.title} description={config.description}/>{!q&&!kind&&!area&&paging.page===1&&<section className="my-6 rounded-2xl border border-border p-6" aria-labelledby="knowledge-intro-title"><h2 id="knowledge-intro-title" className="font-heading text-2xl">What can I learn from FreshPick’s food guides?</h2><p className="mt-3 max-w-3xl leading-7">Browse practical guidance on discovering, comparing, preparing and buying food in Sri Lanka. Check the sources and dates of individual guides before relying on time-sensitive details.</p><nav className="mt-4 flex flex-wrap gap-4" aria-label="Related food knowledge"><Link className="underline" href="/food-atlas">Sri Lankan dishes</Link><Link className="underline" href="/traditions">Food traditions</Link><Link className="underline" href="/food-resources">Food resources</Link></nav></section>}<nav aria-label="Popular guide topics" className="mt-5 flex flex-wrap gap-3"><Link href="/guides?kind=Home%20gardening" className="fp26-action">Grow your own food</Link><Link href="/guides?kind=Home%20cooking" className="fp26-action">Cook at home</Link><Link href="/guides" className="fp26-textlink">All guides</Link></nav><form key={JSON.stringify([q,kind,area])} action="/guides" role="search" className="fp26-filters fp-brand-filters"><label><span>Search guides</span><div><input name="q" defaultValue={q} maxLength={100} placeholder="Home gardens, cooking, breakfast…"/></div></label><label><span>Town or area</span><div><input name="area" list="guide-area-options" autoComplete="off" defaultValue={area} maxLength={100} placeholder="All of Sri Lanka"/><AreaSuggestions id="guide-area-options"/></div></label><label className="fp-filter-select"><span id="guide-type-label">Guide type</span><select aria-labelledby="guide-type-label" name="kind" defaultValue={kind}><option value="">All guides</option>{categories.map(c=><option key={c}>{c}</option>)}</select></label><button className="fp26-action" type="submit">Search</button></form><section className="fp26-guide-section mt-6"><EditorialPagination path="/guides" filters={{q,area,kind}} {...paging} label="guides" publishedTotal={all.length}/>{entries.length?<GuideCards entries={paging.entries}/>:<div className="fp26-empty"><p>No matching published guides yet.</p><Link href="/guides">Browse all</Link></div>}<EditorialPagination position="Bottom" path="/guides" filters={{q,area,kind}} {...paging} label="guides" publishedTotal={all.length}/></section></div>}
