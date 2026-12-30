import DiscoveryHero from '@/components/listings/DiscoveryHero';
import { pagePhotos } from '@/lib/pagePhotos';
import {WeekendDropShelf} from '@/components/discovery/FreshShelves';
import {parseFreshPage} from '@/lib/freshPagination';
import {foodKinds as makerKinds} from '@/lib/makers';
import Link from 'next/link';
import {directoryMetadata} from '@/lib/seo';
export const dynamic='force-dynamic';
type Props={searchParams:Promise<{page?:string|string[];area?:string;kind?:string}>};
export async function generateMetadata({searchParams}:Props){return directoryMetadata('/drops','Upcoming Food Drops & Preorders in Sri Lanka','Discover upcoming small-batch food offerings and contact independent food makers directly about availability.',await searchParams);}
export default async function DropsPage({searchParams}:Props){const params=await searchParams,page=parseFreshPage(params.page),area=typeof params.area==='string'?params.area.trim().slice(0,100):'',kind=makerKinds.find(k=>k===params.kind)||'';
 return <div className="fp26-shell py-8 space-y-6"><DiscoveryHero eyebrow="Limited batches" title="FreshPick drops." description="Small-batch releases, seasonal specials and time-sensitive preorders. Check the maker’s cutoff, collection date, price and availability before arranging a purchase." photo={pagePhotos.drops}><div className="fpl-hero-links"><Link href="/food-feed">FreshPick feed</Link><Link href="/live">Live vendors</Link><Link href="/newsletter">Weekly newsletter</Link></div></DiscoveryHero>
 <form action="/drops" className="flex flex-wrap items-end gap-3"><label className="flex-1 min-w-[150px]">Town or area<input name="area" defaultValue={area} maxLength={100} className="block w-full rounded-lg border border-border bg-background p-3"/></label><label className="flex-1 min-w-[150px]">Food category<select name="kind" defaultValue={kind} className="block w-full rounded-lg border border-border bg-background p-3"><option value="">All categories</option>{makerKinds.map(k=><option key={k}>{k}</option>)}</select></label><button className="fp26-action">Find drops</button><Link className="fp26-textlink" href="/drops">Reset</Link></form>
 <WeekendDropShelf title="Upcoming batches" full page={page} filters={{area,kind}}/>
 <nav aria-label="More food discoveries" className="flex flex-wrap gap-4"><Link className="fp26-textlink" href="/food-products">All food products</Link><Link className="fp26-textlink" href="/makers">Food businesses</Link><Link className="fp26-textlink" href="/seasonal">Seasonal guides</Link></nav><section className="rounded-2xl bg-fp-leaf p-6 text-fp-charcoal"><h2 className="text-2xl font-semibold">Making something special?</h2><p className="mt-2">Approved businesses can publish a batch with an enquiry cutoff and ready date in Business Studio.</p><Link className="mt-3 inline-flex min-h-11 items-center underline font-semibold" href="/dashboard">Open Business Studio</Link></section></div>;}
