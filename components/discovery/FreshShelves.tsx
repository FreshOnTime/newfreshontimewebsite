import Link from 'next/link';
import {SavePick} from '@/components/makers/SavedPicks';
import {FRESH_PAGE_SIZE} from '@/lib/freshPagination';
import {ArrowUpRight} from 'lucide-react';
import {SectionHeading} from './Editorial';
import {MakerItemCard,MakerPhoto} from '@/components/makers/MakerCards';
import {formatMakerDate,formatMakerPrice,makerItemPath} from '@/lib/makers';
import {businessTypeLabel} from '@/lib/businessTypes';
import {freshProducts,availableDrops,newBusinesses} from '@/lib/freshDiscoveryQueries';

const grid='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4';
type ShelfProps={title:string;intro?:string;full?:boolean;page?:number;filters?:{area?:string;kind?:string}};
function PageLinks({path,page,more,filters}:{path:string;page:number;more:boolean;filters?:{area?:string;kind?:string}}){
  const href=(n:number)=>{const params=new URLSearchParams();if(filters?.area)params.set('area',filters.area);if(filters?.kind)params.set('kind',filters.kind);if(n>1)params.set('page',String(n));return path+(params.size?'?'+params.toString():'');};
  return <nav aria-label="Discovery pages" className="mt-6 flex flex-wrap items-center gap-4">
    {page>1&&<Link className="fp26-textlink" href={href(page-1)} rel="prev">Previous page</Link>}
    <span className="text-sm text-muted-foreground">Page {page}</span>
    {more&&page<1000&&<Link className="fp26-textlink" href={href(page+1)} rel="next">Next page</Link>}
  </nav>;
}
function Empty({children}:{children:string}){
  return <div className="border border-border p-6"><p>{children}</p><Link className="fp26-textlink mt-3" href="/food-products">Explore all food products <ArrowUpRight size={16}/></Link></div>;
}
export async function FreshProductShelf({title,intro,full=false,page=1}:ShelfProps){
  const items=await freshProducts(new Date(),full?FRESH_PAGE_SIZE+1:8,full?(page-1)*FRESH_PAGE_SIZE:0).catch(error=>{console.error('Fresh product shelf unavailable',error);return null;});
  if(!items?.length&&!full)return null;
  return <section className="fp-home-panel fp26-guide-section" data-home-section="freshProducts">
    <SectionHeading title={title} href={full?undefined:'/fresh'} label="See what's new"/>
    <p className="fp26-meta mb-4">{intro||'Food products added in the past seven days by approved businesses. Contact makers directly to confirm availability.'}</p>
    {items===null?<Empty>New products are temporarily unavailable.</Empty>:items.length===0?<div className="border border-border rounded-xl p-6"><h3 className="font-semibold">Explore food discoveries</h3><p>Browse published food products, discover independent makers and explore Sri Lankan food guides.</p><div className="flex flex-wrap gap-4 mt-3"><Link href="/food-products" className="fp26-textlink">Food products <ArrowUpRight size={16}/></Link><Link href="/makers" className="fp26-textlink">Food businesses <ArrowUpRight size={16}/></Link><Link href="/guides" className="fp26-textlink">Food guides <ArrowUpRight size={16}/></Link></div></div>:<div className={grid}>{items.slice(0,full?FRESH_PAGE_SIZE:8).map(item=><div key={item.id} className="min-w-0"><MakerItemCard handle={item.supplier.makerHandle} item={item} makerName={item.supplier.name} makerTown={item.supplier.makerTown}/><div className="px-3"><SavePick href={makerItemPath(item.supplier.makerHandle,item.slug)} title={item.name} kind="Product"/></div></div>)}</div>}
    {full&&items!==null&&<PageLinks path="/fresh" page={page} more={items.length>FRESH_PAGE_SIZE}/>}
  </section>;
}
export async function WeekendDropShelf({title,intro,full=false,page=1,filters}:ShelfProps){
  const drops=await availableDrops(new Date(),!full,full?FRESH_PAGE_SIZE+1:8,full?(page-1)*FRESH_PAGE_SIZE:0,filters).catch(error=>{console.error('Drop shelf unavailable',error);return null;});
  if(!drops?.length&&!full)return null;
  return <section className="fp-home-panel fp26-guide-section" data-home-section="weekendDrops">
    <SectionHeading title={title} href={full?undefined:'/drops'} label="All upcoming batches"/>
    <p className="fp26-meta mb-4">{intro||(full?'Upcoming maker-reported batches with open enquiry windows.':'Maker-reported batches due this weekend, with preorders still open.')} Confirm availability directly with the business.</p>
    {drops===null?<Empty>Batch discoveries are temporarily unavailable.</Empty>:drops.length===0?<Empty>No upcoming open batches right now.</Empty>:<div className={grid}>{drops.slice(0,full?FRESH_PAGE_SIZE:8).map(batch=><article key={batch.id} className="fp-item-card overflow-hidden border border-border">
      <Link href={makerItemPath(batch.item.supplier.makerHandle,batch.item.slug)} className="block group">
        <div className="journal-card-media"><MakerPhoto image={batch.item.image} name={batch.item.name}/></div>
        <div className="space-y-2 p-3">
          <p className="text-xs font-semibold text-brand-green">Preorders open</p>
          <h3 className="font-serif text-xl text-brand-green break-words">{batch.item.name}</h3>
          <p className="text-sm text-muted-foreground">{batch.item.supplier.name}{batch.item.supplier.makerTown?' · '+batch.item.supplier.makerTown:''}</p>
          <p className="font-semibold">{formatMakerPrice(batch.price)}</p>
          <p className="text-xs">Ready {formatMakerDate(batch.readyAt)}</p>{batch.note&&<p className="text-sm break-words">{batch.note}</p>}
          <p className="text-xs text-muted-foreground">Enquire by {formatMakerDate(batch.cutoff)}</p>
          <span className="fp26-textlink">View batch details <ArrowUpRight size={15}/></span>
        </div>
      </Link><div className="px-3"><SavePick href={makerItemPath(batch.item.supplier.makerHandle,batch.item.slug)} title={batch.item.name} kind="Product"/></div>
    </article>)}</div>}
    {full&&drops!==null&&<PageLinks path="/drops" page={page} more={drops.length>FRESH_PAGE_SIZE} filters={filters}/>}
  </section>;
}
export async function NewBusinessShelf({title,intro}:ShelfProps){
  const businesses=await newBusinesses().catch(error=>{console.error('New businesses unavailable',error);return [];});
  if(!businesses.length)return null;
  return <section className="fp-home-panel fp26-guide-section" data-home-section="newBusinesses">
    <SectionHeading title={title} href="/makers" label="Explore businesses"/>
    <p className="fp26-meta mb-4">{intro||'Discover approved local businesses added to FreshPick in the past 30 days.'}</p>
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">{businesses.map(b=><Link key={b.id} href={'/makers/'+b.makerHandle} className="group block overflow-hidden rounded-2xl border border-[#dbe2d8] bg-white text-[#171b18] shadow-sm hover:shadow-md focus-visible:outline focus-visible:outline-2">
      <div className="journal-card-media"><MakerPhoto image={b.businessCover||b.businessLogo} name={b.name}/></div>
      <div className="space-y-3 p-5"><p className="text-xs font-semibold text-[#465648]">{businessTypeLabel(b.businessType)}{b.makerTown?' · '+b.makerTown:''}</p><h3 className="font-serif text-2xl text-[#171b18] break-words">{b.name}</h3>{b.makerBio&&<p className="text-sm line-clamp-2">{b.makerBio}</p>}<span className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#171b18] px-4 font-semibold text-[#b9ed93]">Meet the business <ArrowUpRight size={15}/></span></div>
    </Link>)}</div>
  </section>;
}
