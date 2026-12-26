'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ShoppingBag, ArrowRight, Minus, Plus } from 'lucide-react';
import { MakerPhoto } from '@/components/makers/MakerPhoto';
import { TrackedContact } from '@/components/discovery/DiscoveryTracking';
import { formatMakerPrice } from '@/lib/makers';
import { publicPhone } from '@/lib/makerContacts';
import { orderLines, orderTotal, orderMessage, orderWhatsAppHref, type OrderItem } from '@/lib/makerOrder';
import {photoCreditLabel,splitPhotoCredit} from '@/lib/photoCredit';
import { RequestDialog, type RequestProduct } from '@/components/requests/RequestButtons';
type MenuItem=OrderItem & {availability:string;slug:string;kind:string;description:string;image:string|null;enquiry:{href:string;label:string}|null};
export default function VendorMenuOrder({items,supplierId,phone,handle,url,requests}:{items:MenuItem[];supplierId:string;phone:string|null;handle:string;url:string;requests?:{businessName:string;options:string[];noticeHours:number;products:RequestProduct[]}}){
  // With order requests turned on, the order is saved for the owner before WhatsApp opens.
  const [ordering,setOrdering]=useState(false);
  const [quantities,setQuantities]=useState<Record<string,number>>({});
  const storageKey='freshpick:vendor-enquiry:'+supplierId;
  const [loadedKey,setLoadedKey]=useState('');
  useEffect(()=>{try{const raw:unknown=JSON.parse(localStorage.getItem(storageKey)||'{}');const saved:Record<string,number>={};if(raw&&typeof raw==='object'&&!Array.isArray(raw)){for(const item of items){const qty=(raw as Record<string,unknown>)[item.id];if(typeof qty==='number'&&Number.isInteger(qty)&&qty>0&&qty<=999)saved[item.id]=qty;}}setQuantities(saved);}catch{setQuantities({});}setLoadedKey(storageKey);},[storageKey,items]);
  useEffect(()=>{if(loadedKey===storageKey)try{localStorage.setItem(storageKey,JSON.stringify(quantities));}catch{/* Storage is optional. */}},[storageKey,loadedKey,quantities]);
  const destination=publicPhone(phone);
  const lines=orderLines(items,quantities,phone);
  const total=orderTotal(lines);
  const message=orderMessage(lines,url);
  const href=lines.length?orderWhatsAppHref(phone,message):undefined;
  function change(id:string,delta:number){
    setQuantities(previous=>({...previous,[id]:Math.min(999,Math.max(0,(previous[id]||0)+delta))}));
  }
  const count=lines.reduce((n,line)=>n+line.quantity,0);
  return <div className="fp-order-layout">
    <div className="fp-order-catalog min-w-0 space-y-8">
    {[...new Set(items.map(item=>item.kind))].map(kind=><section key={kind} className="mt-8">
      <h2 className="text-2xl font-semibold">{kind}</h2>
      <ul className="fp-order-grid mt-4 grid gap-4 sm:grid-cols-2 print:block">
        {items.filter(item=>item.kind===kind).map(item=>{
          const qty=quantities[item.id]||0;
          const override=publicPhone(item.contactWhatsApp);
          const eligible=!!destination&&(!override||override===destination);
          return <li key={item.id} className="fp-order-item rounded-2xl border p-4 break-inside-avoid print:mb-3">
            {item.image&&<div className="mb-3 print:hidden"><MakerPhoto image={item.image} name={item.name}/>{splitPhotoCredit(item.description).credit&&<p className="fp-photo-credit-line">{photoCreditLabel(splitPhotoCredit(item.description).credit!)}</p>}</div>}
            <Link className="fp-order-item-title font-semibold text-lg" href={'/makers/'+handle+'/items/'+item.slug}>{item.name}</Link>
            <p className="mt-1 text-sm text-muted-foreground print:text-black">{splitPhotoCredit(item.description).text}</p>
            <p className="mt-2 font-semibold">{item.price===null?'Price on enquiry':formatMakerPrice(item.price)}</p>
            <p className="mt-1 text-sm">{item.availability}</p>
            {eligible?<div className="fp-order-quantity mt-4 flex items-center gap-2 print:hidden">
              <button type="button" aria-label={'Decrease '+item.name+' quantity'} disabled={qty===0} onClick={()=>change(item.id,-1)} className="fp-order-minus h-11 w-11 rounded-full border disabled:opacity-40"><Minus size={20} aria-hidden="true"/></button>
              <output aria-label={item.name+' quantity'} className="w-10 text-center font-semibold tabular-nums">{qty}</output>
              <button type="button" aria-label={'Increase '+item.name+' quantity'} disabled={qty===999} onClick={()=>change(item.id,1)} className="fp-order-plus h-11 w-11 rounded-full border disabled:opacity-40"><Plus size={20} aria-hidden="true"/></button>
            </div>:<p className="mt-3 text-sm print:hidden">Enquire about this item directly using the available contact options.</p>}
            {item.enquiry&&<TrackedContact supplierId={supplierId} itemId={item.id} href={item.enquiry.href} className="mt-3 inline-flex min-h-11 items-center text-sm underline print:hidden" rel="noopener noreferrer nofollow">{item.enquiry.label}</TrackedContact>}
          </li>;
        })}
      </ul>
    </section>)}
    </div>
    {!!items.length&&<section className="fp-order-summary rounded-2xl p-5 print:hidden" id="your-order" aria-label="Your order">
      <h2 className="flex items-center gap-2 text-2xl font-semibold"><ShoppingBag size={24} aria-hidden="true"/> Your order</h2>
      <div aria-live="polite" className="my-3 space-y-2">
        {lines.length?lines.map(line=><p key={line.id} className="flex justify-between gap-3"><span>{line.quantity} × {line.name}</span><span>{line.price===null?'Enquire':formatMakerPrice(Math.round(Number(line.price)*100)*line.quantity/100)}</span></p>):<p>Choose quantities from the catalogue to get started.</p>}
        {!!lines.length&&<p className="font-semibold">{total===null?'Final price to be confirmed by the vendor':'Estimated total: '+formatMakerPrice(total)}</p>}
        {!!count&&<div className="flex items-center justify-between"><p className="text-sm">{count} selected</p><button type="button" className="min-h-11 underline" onClick={()=>setQuantities({})}>Clear enquiry</button></div>}
      </div>
      {href&&requests?<button type="button" onClick={()=>setOrdering(true)} className="fp-order-primary w-full"><span>Continue order on WhatsApp</span><ArrowRight size={20} aria-hidden="true"/></button>:href?<TrackedContact supplierId={supplierId} href={href} target="_blank" rel="noopener noreferrer nofollow" className="fp-order-primary w-full"><span>Continue order on WhatsApp</span><ArrowRight size={20} aria-hidden="true"/></TrackedContact>:<button type="button" disabled className="fp-order-disabled min-h-12 w-full rounded-full border px-5 font-semibold">Continue order on WhatsApp</button>}
      {!destination&&<p className="fp-order-summary-note mt-2 text-sm">Ordering coming soon. Contact the business directly until it adds a WhatsApp number.</p>}
      <p className="fp-order-summary-note mt-3 text-sm">The vendor confirms availability, price and pickup or delivery directly. No payment is collected here.</p>
      {requests&&<RequestDialog {...requests} supplierId={supplierId} type={ordering?'order':null} onClose={()=>setOrdering(false)} initialQuantities={quantities}/>}
    </section>}
  </div>;
}
