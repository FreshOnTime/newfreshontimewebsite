import DiscoveryHero from '@/components/listings/DiscoveryHero';
import { pagePhotos } from '@/lib/pagePhotos';
import Link from 'next/link';
import {nationwideArea} from '@/lib/foodDepartments';
import {pageNumber} from '@/lib/discovery';
import {ArrowUpRight} from 'lucide-react';
import AreaSuggestions from '@/components/discovery/AreaSuggestions';
import {directoryMetadata} from '@/lib/seo';
import {feedKinds,readPublicFoodFeed} from '@/lib/publicFoodFeed';
import {SavePick} from '@/components/makers/SavedPicks';
import {listLiveVendors} from '@/lib/liveVendorService';
import {fieldNotes,notePath} from '@/lib/fieldNotes';
import {liveDate} from '@/lib/liveVendor';
export const dynamic='force-dynamic';
type Props={searchParams:Promise<{kind?:string;area?:string;page?:string}>};
export async function generateMetadata({searchParams}:Props){return directoryMetadata('/food-feed','FreshPick Feed | New food discoveries in Sri Lanka','Explore recent food products, business stories, upcoming drops, food culture and reported live vendors.',await searchParams);}
export default async function FoodFeed({searchParams}:Props){
 const p=await searchParams,kind=feedKinds.find(k=>k===p.kind)||'',area=nationwideArea(p.area),page=Math.min(100,pageNumber(p.page));
 const [feed,live]=await Promise.all([readPublicFoodFeed(new Date(),{kind,area,page}),listLiveVendors().catch(()=>null)]);
 const rows=feed.entries;
 const href=(n:number)=>{const params=new URLSearchParams();if(kind)params.set('kind',kind);if(area)params.set('area',area);if(n>1)params.set('page',String(n));return '/food-feed'+(params.size?'?'+params.toString():'');};
 const liveRows=(live||[]).filter(v=>!area||v.area.toLowerCase().includes(area.toLowerCase())).slice(0,6);
 return <div className="fp26-shell fp-feed-page py-8 space-y-8"><DiscoveryHero eyebrow="FreshPick / Discover" title="The FreshPick feed." description="New finds from the last seven days, open small-batch drops and food discoveries across Sri Lanka." photo={pagePhotos.foodFeed}><div className="fpl-hero-links"><Link className="fp26-action" href="/following">Your following feed</Link><Link href="/newsletter">Get the weekly edit</Link><Link href="/discover">Explore all food</Link></div></DiscoveryHero>
 <form action="/food-feed#updates" method="get" role="search" className="fp-feed-filters"><label className="min-w-0">Update type<select className="block w-full rounded-xl border border-border bg-background p-3" name="kind" defaultValue={kind}><option value="">All updates</option>{feedKinds.map(k=><option key={k}>{k}</option>)}</select></label><label className="flex-1 min-w-[160px]">Town or area<input name="area" list="feed-areas" defaultValue={area} maxLength={100} className="block w-full rounded-xl border border-border bg-background p-3" placeholder="All Sri Lanka"/><AreaSuggestions id="feed-areas"/></label><button type="submit" className="fp26-action">Apply filters</button><Link className="fp26-textlink" href="/food-feed">Reset</Link></form>
 {feed.partial&&<p role="status">Some sources are temporarily unavailable. <Link href={href(page)} className="underline">Retry feed</Link>. Showing available results.</p>}
 <section aria-labelledby="updates"><div className="fp-feed-heading"><div><p className="fp26-label">What’s new</p><h2 id="updates" className="font-heading text-3xl scroll-mt-28">Recent discoveries</h2></div><p role="status">{rows.length} updates on this page{area?' · '+area:''}</p></div><p className="text-sm text-muted-foreground mt-2">Availability and prices are business-reported. Confirm directly before purchasing.</p>{rows.length?<div className="fp-feed-grid mt-4">{rows.map(e=><article key={e.id} className="fp-feed-card" data-feed-kind={e.kind} data-feed-entry={e.id}><p className="fp-feed-kind">{e.kind}</p><p className="fp-feed-byline">{e.business}{e.area?' · '+e.area:''}</p><h3 className="fp-feed-title"><Link href={e.href}>{e.title}</Link></h3><p className="text-sm">{e.body}</p><div className="fp-feed-card-bottom"><time dateTime={e.date}>{new Intl.DateTimeFormat('en-LK',{dateStyle:'medium',timeZone:'Asia/Colombo'}).format(new Date(e.date))}</time><div><Link className="fp26-textlink" href={e.href}>View discovery <ArrowUpRight size={16}/></Link><SavePick href={e.href} title={e.title} kind={e.kind}/></div></div></article>)}</div>:<p className="mt-4">No matching updates yet. <Link href="/makers" className="underline">Discover businesses</Link> or <Link href="/stories" className="underline">read the journal</Link>.</p>}{(page>1||feed.more)&&<nav aria-label="Feed pages" className="fp26-pagination">{page>1&&<Link href={href(page-1)}>Previous</Link>}<span>Page {page}</span>{feed.more&&<Link href={href(page+1)}>Next</Link>}</nav>}</section>
 <section className="rounded-2xl bg-fp-charcoal-raised p-6 text-fp-on-dark"><h2 className="text-2xl font-semibold">Live around you</h2><p className="mt-2 text-fp-on-dark-muted">Reported stops at page load, not continuous tracking.</p>{live===null?<p>Live stops temporarily unavailable.</p>:liveRows.length?<ul className="mt-4 space-y-3">{liveRows.map(v=><li key={v.handle}><Link className="text-fp-leaf underline" href={'/makers/'+v.handle}>{v.name}</Link> · {v.area} · reported until {liveDate(v.servingUntil)}</li>)}</ul>:<p className="mt-3">No matching reported stops.</p>}<Link href="/live" className="mt-4 inline-block text-fp-leaf underline">Open refreshing Live directory</Link></section>
 <section><h2 className="text-2xl font-semibold">From the journal</h2><div className="fp-feed-grid mt-4">{fieldNotes.slice(0,6).map(n=><Link key={n.slug} className="fp-feed-card" href={notePath(n)}><p className="text-xs text-muted-foreground">{n.category}</p><h3 className="font-semibold mt-2">{n.title}</h3><p className="text-sm mt-2">{n.excerpt}</p></Link>)}</div></section>
 </div>;
}
