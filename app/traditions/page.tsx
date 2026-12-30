import { pagePhotos } from '@/lib/pagePhotos';
import {cache} from 'react';
import {editorialIndex} from '@/lib/editorialIndex';
import {getPageConfig} from '@/lib/sitePages';
import Link from 'next/link';
import {EditorialHeader} from '@/components/discovery/Editorial';
import {readPublishedContent,contentPath} from '@/lib/discoveryContent';
import EditorialPagination from '@/components/discovery/EditorialPagination';
import {editorialCategories,editorialQuery,matchTraditions} from '@/lib/editorialListing';
import {serializeJsonLd} from '@/lib/seo';
export const dynamic='force-dynamic';
type Props={searchParams:Promise<{q?:string;kind?:string;page?:string}>};
const load = cache(async () => Promise.all([getPageConfig('traditions'),readPublishedContent('tradition')]));
async function listing({searchParams}:Props) {
  const params=await searchParams;
  const [config,all]=await load();
  const categories=editorialCategories(all), kind=categories.find(c=>c===params.kind)||'';
  all.sort((a,b)=>Number(b.slug==='christmas-food-traditions')-Number(a.slug==='christmas-food-traditions'));
  const q=editorialQuery(params.q);
  const entries=matchTraditions(all,q,kind);
  const index=editorialIndex('/traditions',config,params,entries,t=>({name:t.title,path:contentPath(t.kind,t.slug)}));
  return {...index,all,categories,kind,q,entries,c:config};
}
export async function generateMetadata(props:Props) {
  return (await listing(props)).metadata;
}
export default async function Traditions({searchParams}:Props){
  const {all,categories,kind,q,entries,c,paging,schema}=await listing({searchParams});
  return <div className="fp26-shell fp-culture-page fp-charcoal-discovery">
  {schema&&<script type="application/ld+json" dangerouslySetInnerHTML={{__html:serializeJsonLd(schema)}}/>}
  <EditorialHeader photo={pagePhotos.traditions} eyebrow={c.eyebrow} title={c.title} description={c.description}/>{!q&&!kind&&paging.page===1&&<section className="my-6 rounded-2xl border border-border p-6" aria-labelledby="knowledge-intro-title"><h2 id="knowledge-intro-title" className="font-heading text-2xl">What are Sri Lankan food traditions?</h2><p className="mt-3 max-w-3xl leading-7">Sri Lankan food traditions include dishes and practices associated with everyday meals, regional communities and celebrations. Practices vary among families and regions.</p><nav className="mt-4 flex flex-wrap gap-4" aria-label="Related food knowledge"><Link className="underline" href="/food-atlas">Dish definitions</Link><Link className="underline" href="/guides">Practical food guides</Link><Link className="underline" href="/editorial-policy">Editorial standards</Link></nav></section>}{!q&&!kind&&paging.page===1&&entries.some(t=>t.slug==='christmas-food-traditions')&&<section className="mt-6 rounded-3xl bg-fp-charcoal p-6 text-fp-on-dark sm:p-10"><p className="text-xs font-semibold uppercase tracking-widest text-fp-leaf">Featured tradition · December</p><h2 className="mt-3 font-heading text-3xl font-semibold sm:text-5xl">Christmas at the Sri Lankan table.</h2><p className="mt-4 max-w-xl text-fp-on-dark-muted">Discover festive baking, love cake, breudher and the traditions of sharing food with family and neighbours.</p><div className="mt-5 flex flex-wrap gap-3"><Link href="/traditions/christmas-food-traditions" className="inline-flex min-h-12 items-center rounded-full bg-fp-leaf-hover px-5 font-semibold text-fp-charcoal">Read the Christmas tradition</Link><Link href="/seasonal" className="inline-flex min-h-12 items-center rounded-full border border-fp-leaf px-5 text-fp-leaf">Festive food guide</Link></div></section>}<form action="/traditions" role="search" className="fp26-filters fp-atlas-search" key={JSON.stringify([q,kind])}><label><span>Search traditions</span><input name="q" defaultValue={q} maxLength={100} placeholder="Hoppers, Christmas, Jaffna…"/></label><label><span>Tradition category</span><select name="kind" defaultValue={kind}><option value="">All traditions</option>{categories.map(c=><option key={c}>{c}</option>)}</select></label><button className="fp26-action" type="submit">Search</button></form><section className="fp26-guide-section"><EditorialPagination path="/traditions" filters={{q,kind}} {...paging} label="traditions" publishedTotal={all.length}/>{entries.length?<div className="fp-atlas-grid fp-traditions-grid">{paging.entries.map((t,i)=><Link key={t.slug} data-editorial-entry={t.slug} className="fp-atlas-card fp-tradition-card" href={contentPath(t.kind,t.slug)}><span className="fp-tradition-number">{String(paging.start+i).padStart(2,"0")}</span><p className="fp26-label">{t.category}</p><h3>{t.title}</h3><p>{t.summary}</p><span className="fp26-textlink">Read the story</span></Link>)}</div>:<p>No matching published food traditions.</p>}<EditorialPagination path="/traditions" filters={{q,kind}} {...paging} label="traditions" publishedTotal={all.length}/></section><Link href="/food-atlas" className="fp26-action">Explore the Food Atlas</Link></div>}
