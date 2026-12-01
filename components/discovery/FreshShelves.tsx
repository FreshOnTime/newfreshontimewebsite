import Link from 'next/link';
import {ArrowUpRight} from 'lucide-react';
import {SectionHeading} from './Editorial';
import {MakerItemCard,MakerPhoto} from '@/components/makers/MakerCards';
import {formatMakerDate,formatMakerPrice,makerItemPath} from '@/lib/makers';
import {businessTypeLabel} from '@/lib/businessTypes';
import {freshProducts,availableDrops,newBusinesses} from '@/lib/freshDiscoveryQueries';

const grid='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4';
type ShelfProps={title:string;intro?:string;full?:boolean};
function Empty({children}:{children:string}){
  return <div className="border border-border p-6"><p>{children}</p><Link className="fp26-textlink mt-3" href="/food-products">Explore all food products <ArrowUpRight size={16}/></Link></div>;
}
export async function FreshProductShelf({title,intro,full=false}:ShelfProps){
  const items=await freshProducts(new Date(),full?48:8).catch(error=>{console.error('Fresh product shelf unavailable',error);return null;});
  if(!items?.length&&!full)return null;
  return <section className="fp-home-panel fp26-guide-section" data-home-section="freshProducts">
    <SectionHeading title={title} href={full?undefined:'/fresh'} label="See what's new"/>
    <p className="fp26-meta mb-4">{intro||'Food products added in the past seven days by approved businesses. Contact makers directly to confirm availability.'}</p>
    {items===null?<Empty>New products are temporarily unavailable.</Empty>:items.length===0?<Empty>No products added in the past seven days yet.</Empty>:<div className={grid}>{items.map(item=><MakerItemCard key={item.id} handle={item.supplier.makerHandle} item={item} makerName={item.supplier.name} makerTown={item.supplier.makerTown}/>)}</div>}
  </section>;
}
export async function WeekendDropShelf({title,intro,full=false}:ShelfProps){
  const drops=await availableDrops(new Date(),!full,full?48:8).catch(error=>{console.error('Drop shelf unavailable',error);return null;});
  if(!drops?.length&&!full)return null;
  return <section className="fp-home-panel fp26-guide-section" data-home-section="weekendDrops">
    <SectionHeading title={title} href={full?undefined:'/drops'} label="All upcoming batches"/>
    <p className="fp26-meta mb-4">{intro||(full?'Upcoming maker-reported batches with open enquiry windows.':'Maker-reported batches due this weekend, with preorders still open.')} Confirm availability directly with the business.</p>
    {drops===null?<Empty>Batch discoveries are temporarily unavailable.</Empty>:drops.length===0?<Empty>No upcoming open batches right now.</Empty>:<div className={grid}>{drops.map(batch=><article key={batch.id} className="fp-item-card overflow-hidden border border-border">
      <Link href={makerItemPath(batch.item.supplier.makerHandle,batch.item.slug)} className="block group">
        <div className="journal-card-media"><MakerPhoto image={batch.item.image} name={batch.item.name}/></div>
        <div className="space-y-2 p-3">
          <p className="text-xs font-semibold text-brand-green">Preorders open</p>
          <h3 className="font-serif text-xl text-brand-green break-words">{batch.item.name}</h3>
          <p className="text-sm text-muted-foreground">{batch.item.supplier.name}{batch.item.supplier.makerTown?' · '+batch.item.supplier.makerTown:''}</p>
          <p className="font-semibold">{formatMakerPrice(batch.price)}</p>
          <p className="text-xs">Ready {formatMakerDate(batch.readyAt)}</p>
          <p className="text-xs text-muted-foreground">Enquire by {formatMakerDate(batch.cutoff)}</p>
          <span className="fp26-textlink">View batch details <ArrowUpRight size={15}/></span>
        </div>
      </Link>
    </article>)}</div>}
  </section>;
}
export async function NewBusinessShelf({title,intro}:ShelfProps){
  const businesses=await newBusinesses().catch(error=>{console.error('New businesses unavailable',error);return [];});
  if(!businesses.length)return null;
  return <section className="fp-home-panel fp26-guide-section" data-home-section="newBusinesses">
    <SectionHeading title={title} href="/makers" label="Explore businesses"/>
    <p className="fp26-meta mb-4">{intro||'Discover approved food businesses added to FreshPick in the past 30 days.'}</p>
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">{businesses.map(b=><Link key={b.id} href={'/makers/'+b.makerHandle} className="fp-item-card block overflow-hidden border border-border">
      <div className="journal-card-media"><MakerPhoto image={b.businessCover||b.businessLogo} name={b.name}/></div>
      <div className="space-y-2 p-3"><p className="text-xs text-muted-foreground">{businessTypeLabel(b.businessType)}{b.makerTown?' · '+b.makerTown:''}</p><h3 className="font-serif text-xl text-brand-green break-words">{b.name}</h3>{b.makerBio&&<p className="text-sm line-clamp-2">{b.makerBio}</p>}<span className="fp26-textlink">Meet the business <ArrowUpRight size={15}/></span></div>
    </Link>)}</div>
  </section>;
}
