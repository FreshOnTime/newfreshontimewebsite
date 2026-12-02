import Link from 'next/link';
import {christmasTradition} from '@/lib/christmasTradition';
import {seasonalMedia,findSeasonalMedia} from '@/lib/seasonalMedia';
import {SeasonalPhoto} from './SeasonalPhoto';
import {SeasonalPhotoCredit} from './SeasonalPhotoCredit';
import {ArrowUpRight,ArrowRight,Gift,CakeSlice,BriefcaseBusiness,Utensils,CalendarDays,Compass,Check,Store} from 'lucide-react';
import {MakerItemCard} from '@/components/makers/MakerCards';
import {seasonalTopics,seasonalPath,referencesFor,showSeasonalHomepage,type SeasonalTopic} from '@/lib/seasonalDiscovery';
import {seasonalItems} from '@/lib/seasonalQueries';
import {seasonalFieldNotes} from '@/lib/seasonalFieldNotes';
import {notePath} from '@/lib/fieldNotes';

const visuals={
 'christmas-hampers':{label:'Christmas hampers',detail:'Thoughtful food gifts',media:seasonalMedia['christmas-hampers'],icon:Gift},
 'christmas-cakes':{label:'Christmas cakes',detail:'Bakes & sweet traditions',media:seasonalMedia['christmas-cakes'],icon:CakeSlice},
 'corporate-food-gifts':{label:'Corporate food gifts',detail:'For teams & clients',media:seasonalMedia['corporate-food-gifts'],icon:BriefcaseBusiness},
 'festive-catering':{label:'Festive catering',detail:'Gather around the table',media:seasonalMedia['festive-catering'],icon:Utensils},
} as const;
const visualFor=(slug?:string)=>Object.prototype.hasOwnProperty.call(visuals,slug||'')?visuals[slug as keyof typeof visuals]:visuals['festive-catering'];

export function SeasonalHero({topic,home=false}:{topic?:SeasonalTopic;home?:boolean}){
 const visual=visualFor(topic?.slug);
 return <header className="fp-seasonal-banner"><div className="fp-seasonal-hero-copy"><div className="fp-seasonal-kicker"><span className="fp-seasonal-dot"/> The festive edit <span className="fp-seasonal-divider"/> Sri Lanka</div>{home?<h2 id="seasonal-home-title">Good food.<br/><em>Great gatherings.</em></h2>:<h1>{topic?topic.title:<>Christmas &amp; New Year<br/><em>food in Sri Lanka.</em></>}</h1>}<p>{topic?topic.intro:'Discover thoughtful hampers, festive bakes, corporate food gifts and food for the moments that bring us together.'}</p><div className="fp-seasonal-actions">{home?<Link className="fp-seasonal-cta" href={seasonalPath()}>Explore the festive edit <ArrowUpRight size={19} aria-hidden="true"/></Link>:<Link className="fp-seasonal-cta" href="#seasonal-collections">Explore collections <ArrowRight size={18} aria-hidden="true"/></Link>}{!home&&<Link className="fp-seasonal-quiet" href="/requests">Request a quotation <ArrowUpRight size={15} aria-hidden="true"/></Link>}</div><div className="fp-seasonal-note"><CalendarDays size={15} aria-hidden="true"/> Christmas &amp; New Year <span>·</span> Discover and contact businesses directly</div></div><div className="fp-seasonal-hero-photo"><SeasonalPhoto media={visual.media} sizes="(max-width:767px) 92vw, 40vw"/><div className="fp-seasonal-photo-mark"><span>FRESH<span className="fp-seasonal-mark-accent">PICK</span></span><small>Food worth discovering.</small></div><span className="fp-seasonal-photo-credit">Illustrative food photography</span></div></header>;
}

export function SeasonalTopics({current,compact=false}:{current?:string;compact?:boolean}){
 return <section id="seasonal-collections" className={'fp-seasonal-collections'+(compact?' fp-seasonal-compact':'')} aria-labelledby="seasonal-collections-title"><div className="fp-seasonal-heading"><div><p className="fp-seasonal-eyebrow">The collection</p><h2 id="seasonal-collections-title">{current?'More seasonal food guides':'Find something for every occasion.'}</h2></div></div><div className="fp-seasonal-topics">{seasonalTopics.map(t=>{const v=visualFor(t.slug),Icon=v.icon;return <Link key={t.slug} href={seasonalPath(t.slug)} aria-current={current===t.slug?'page':undefined} className="fp-seasonal-topic"><div className="fp-seasonal-topic-photo"><SeasonalPhoto media={v.media} decorative sizes="(max-width:520px) 45vw, (max-width:900px) 44vw, 23vw"/><span className="fp-seasonal-icon"><Icon size={19} aria-hidden="true"/></span></div><div className="fp-seasonal-topic-copy"><p>{v.detail}</p><h3>{v.label}</h3><ArrowUpRight className="fp-seasonal-topic-arrow" size={20} aria-hidden="true"/></div></Link>})}</div></section>;
}

export function SeasonalReferences({topic,limit,compact=false}:{topic?:SeasonalTopic;limit?:number;compact?:boolean}){
 const rows=referencesFor(topic?.slug).slice(0,limit);
 if(!rows.length)return null;
 return <section className={'fp-seasonal-references'+(compact?' fp-seasonal-references-compact':'')}><div className="fp-seasonal-heading"><div><p className="fp-seasonal-eyebrow">From the food scene</p><h2>Seasonal finds worth exploring.</h2></div>{compact&&<Link href={seasonalPath()} className="fp-seasonal-quiet">All seasonal guides <ArrowUpRight size={16} aria-hidden="true"/></Link>}</div><p className="fp-seasonal-disclosure">Independent editorial references, not verified FreshPick sellers or paid placements. Sources checked on 2 December 2026; confirm current offers, prices and availability with the business.</p><div className="fp-seasonal-reference-grid">{rows.map((r,i)=><article key={r.id} className="fp-seasonal-reference"><div className="fp-seasonal-reference-top"><span className="fp-seasonal-reference-index">{String(i+1).padStart(2,'0')}</span><span className="fp-seasonal-ref-label">Editorial reference</span></div><h3>{r.name}</h3><p>{r.summary}</p><a href={r.url} target="_blank" rel="noopener noreferrer" className="fp-seasonal-source">Official seasonal page <ArrowUpRight size={16} aria-hidden="true"/></a></article>)}</div></section>;
}

export async function SeasonalProducts({topic,limit=8,compact=false}:{topic?:SeasonalTopic;limit?:number;compact?:boolean}){
 const rows=await seasonalItems(topic,limit);
 if(compact&&(!rows||!rows.length))return <div className="fp-seasonal-home-footer"><div><Store size={20} aria-hidden="true"/><span>Have something festive to share?</span></div><Link href="/join" className="fp-seasonal-quiet">List your food business <ArrowUpRight size={16} aria-hidden="true"/></Link></div>;
 return <section className="fp-seasonal-products"><div className="fp-seasonal-heading"><div><p className="fp-seasonal-eyebrow">The FreshPick catalogue</p><h2>Seasonal listings on FreshPick</h2></div><Link href="/food-products" className="fp-seasonal-quiet">Browse food products <ArrowUpRight size={16} aria-hidden="true"/></Link></div><p className="fp-seasonal-disclosure">Published listings that mention seasonal food. A match does not establish current stock or a confirmed Christmas offer.</p>{rows===null?<p role="status" className="fp-seasonal-empty">Listings temporarily unavailable. Please try again later.</p>:rows.length?<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{rows.map(item=><MakerItemCard key={item.id} item={item} handle={item.supplier.makerHandle} makerName={item.supplier.name} makerTown={item.supplier.makerTown}/>)}</div>:<div className="fp-seasonal-empty"><div className="fp-seasonal-empty-icon"><Compass size={25} aria-hidden="true"/></div><div><h3>Discover something new.</h3><p>No matching seasonal products have been published on FreshPick yet. Explore all food gifts or share your own festive offerings.</p></div><Link className="fp-seasonal-cta" href="/gifting">Explore food gifts <ArrowUpRight size={17} aria-hidden="true"/></Link><Link className="fp-seasonal-quiet" href="/join">List your products</Link></div>}</section>;
}

export function SeasonalPlanning({topic}:{topic?:SeasonalTopic}){
 const checks=topic?.checks||['Compare contents, quantity and budget.','Confirm preorder lead times and preferred dates.','Discuss food preferences and dietary requirements directly.','Confirm collection or delivery arrangements for December 24, 25 and 31.'];
 return <section className="fp-seasonal-planning"><div><p className="fp-seasonal-eyebrow">A little planning goes a long way</p><h2>{topic?'What to check before placing an order':'Make the occasion yours.'}</h2><p>FreshPick helps you discover food businesses, but does not process orders or guarantee availability. Arrange purchases directly with the business.</p><Link className="fp-seasonal-cta" href="/requests">Request a quotation <ArrowUpRight size={17} aria-hidden="true"/></Link></div><ol>{checks.map(check=><li key={check}><span><Check size={17} aria-hidden="true"/></span>{check}</li>)}</ol></section>;
}

export function SeasonalBusinessCTA(){return <section className="fp-seasonal-business"><div><p className="fp-seasonal-eyebrow">For food businesses</p><h2>Bring your festive creations to the table.</h2><p>Publish your seasonal products, gifting options and upcoming batches.</p></div><Link className="fp-seasonal-dark-button" href="/join">Join FreshPick <ArrowUpRight size={18} aria-hidden="true"/></Link></section>}

export function SeasonalJournal({topic,compact=false}:{topic?:SeasonalTopic;compact?:boolean}){
 const rows=seasonalFieldNotes.filter(n=>!topic||n.seasonalTopic===topic.slug);
 if(!rows.length)return null;
 return <section className="fp-seasonal-journal"><div className="fp-seasonal-heading"><div><p className="fp-seasonal-eyebrow">The festive journal</p><h2>Good reads for the season.</h2></div><Link className="fp-seasonal-quiet" href="/stories">Read the journal <ArrowUpRight size={16} aria-hidden="true"/></Link></div>{(!topic||topic.slug==='christmas-cakes')&&<Link className="fp-seasonal-quiet" href={christmasTradition.path}>Explore Sri Lankan Christmas food traditions <ArrowUpRight size={16} aria-hidden="true"/></Link>}<div className={'fp-seasonal-journal-grid'+(compact?' fp-seasonal-journal-compact':'')}>{rows.map(n=>{const media=findSeasonalMedia(n.image);if(!media)return null;return <Link href={notePath(n)} key={n.slug} className="fp-seasonal-journal-card"><div className="fp-seasonal-journal-image"><SeasonalPhoto media={media} decorative sizes="(max-width:520px) 35vw, (max-width:1000px) 45vw, 25vw"/></div><div className="fp-seasonal-journal-copy"><p className="fp-seasonal-eyebrow">{n.category}</p><h3>{n.title}</h3><p>{n.excerpt}</p><span>Read the guide <ArrowUpRight size={15} aria-hidden="true"/></span></div></Link>})}</div></section>;
}
export function SeasonalImageCredits(){return <details className="fp-seasonal-image-credits"><summary>Editorial photography &amp; credits</summary><ul>{Object.values(seasonalMedia).map(m=><li key={m.src}><SeasonalPhotoCredit media={m}/></li>)}</ul></details>}
export async function SeasonalHomepage(){
 if(!showSeasonalHomepage())return null;
 return <section data-home-section="seasonal" aria-labelledby="seasonal-home-title" className="fp-seasonal-home"><SeasonalHero home/><SeasonalTopics compact/><SeasonalJournal compact/><SeasonalReferences limit={4} compact/><SeasonalProducts limit={4} compact/><SeasonalImageCredits/></section>;
}
