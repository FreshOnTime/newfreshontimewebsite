import Link from 'next/link';
import {ArrowUpRight,Gift,CakeSlice,BriefcaseBusiness,Utensils} from 'lucide-react';
import {MakerItemCard} from '@/components/makers/MakerCards';
import {seasonalTopics,seasonalPath,referencesFor,showSeasonalHomepage,type SeasonalTopic} from '@/lib/seasonalDiscovery';
import {seasonalItems} from '@/lib/seasonalQueries';
const icons=[Gift,CakeSlice,BriefcaseBusiness,Utensils];
export function SeasonalTopics({current}:{current?:string}){
 return <div className="fp-seasonal-topics">{seasonalTopics.map((t,i)=>{const Icon=icons[i];return <Link key={t.slug} href={seasonalPath(t.slug)} aria-current={current===t.slug?'page':undefined} className="fp-seasonal-topic"><Icon size={22} aria-hidden="true"/><span>{t.title}</span><ArrowUpRight size={17} aria-hidden="true"/></Link>})}</div>;
}
export function SeasonalReferences({topic,limit}:{topic?:SeasonalTopic;limit?:number}){
 const rows=referencesFor(topic?.slug).slice(0,limit);
 if(!rows.length)return null;
 return <section className="fp-seasonal-references space-y-3"><h2 className="font-serif text-2xl">Seasonal food finds from official sources</h2><p className="text-sm">Independent editorial references, not verified FreshPick sellers or paid placements. Sources checked on 2 December 2026; confirm current offers, prices and availability with the business.</p><div className="grid gap-3 sm:grid-cols-2">{rows.map(r=><article key={r.id} className="fp-seasonal-reference"><p className="text-xs font-semibold uppercase tracking-wide">External editorial reference</p><h3 className="font-serif text-xl">{r.name}</h3><p className="text-sm">{r.summary}</p><a href={r.url} target="_blank" rel="noopener noreferrer" className="fp-seasonal-source">Official seasonal page <ArrowUpRight size={15} aria-hidden="true"/></a></article>)}</div></section>;
}
export async function SeasonalProducts({topic,limit=8}:{topic?:SeasonalTopic;limit?:number}){
 const rows=await seasonalItems(topic,limit);
 return <section className="space-y-3"><h2 className="font-serif text-2xl">Seasonal listings on FreshPick</h2><p className="text-sm">Published listings that mention seasonal food. A match does not establish current stock or a confirmed Christmas offer.</p>{rows===null?<p className="text-sm">Listings temporarily unavailable.</p>:rows.length?<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{rows.map(item=><MakerItemCard key={item.id} item={item} handle={item.supplier.makerHandle} makerName={item.supplier.name} makerTown={item.supplier.makerTown}/>)}</div>:<div className="fp-seasonal-empty"><p>No matching seasonal products published on FreshPick yet.</p><Link className="fp26-textlink" href="/gifting">Explore all food gifts</Link> · <Link className="fp26-textlink" href="/join">Publish your seasonal products</Link></div>}</section>;
}
export async function SeasonalHomepage(){
 if(!showSeasonalHomepage())return null;
 return <section data-home-section="seasonal" aria-labelledby="seasonal-home-title" className="fp-seasonal-home"><div className="fp-seasonal-banner"><p className="fp-seasonal-kicker">The festive edit · Sri Lanka</p><h2 id="seasonal-home-title">Good food for the festive season.</h2><p>Christmas hampers, festive cakes, corporate gifts and food for your year-end gatherings. Discover what local businesses are offering and plan your celebrations.</p><Link className="fp-seasonal-cta" href={seasonalPath()}>Explore Christmas &amp; New Year food <ArrowUpRight size={18}/></Link></div><SeasonalTopics/><SeasonalReferences limit={4}/><SeasonalProducts limit={4}/></section>;
}
