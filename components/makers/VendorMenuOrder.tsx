'use client';
import { useState } from 'react';
import Link from 'next/link';
import { MakerPhoto } from '@/components/makers/MakerPhoto';
import { TrackedContact } from '@/components/discovery/DiscoveryTracking';
import { formatMakerPrice } from '@/lib/makers';
import { publicPhone } from '@/lib/makerContacts';
import { orderLines, orderTotal, orderMessage, orderWhatsAppHref, type OrderItem } from '@/lib/makerOrder';
type MenuItem=OrderItem & {slug:string;kind:string;description:string;image:string|null;enquiry:{href:string;label:string}|null};
export default function VendorMenuOrder({items,supplierId,name,phone,handle,url}:{items:MenuItem[];supplierId:string;name:string;phone:string|null;handle:string;url:string}){
  const [quantities,setQuantities]=useState<Record<string,number>>({});
  const destination=publicPhone(phone);
  const lines=orderLines(items,quantities,phone);
  const total=orderTotal(lines);
  const message=orderMessage(name,lines,url);
  const href=lines.length?orderWhatsAppHref(phone,message):undefined;
  function change(id:string,delta:number){
    setQuantities(previous=>({...previous,[id]:Math.min(999,Math.max(0,(previous[id]||0)+delta))}));
  }
  const count=lines.reduce((n,line)=>n+line.quantity,0);
  return <div className="space-y-8">
    {[...new Set(items.map(item=>item.kind))].map(kind=><section key={kind} className="mt-8">
      <h2 className="text-2xl font-semibold">{kind}</h2>
      <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 print:block">
        {items.filter(item=>item.kind===kind).map(item=>{
          const qty=quantities[item.id]||0;
          const override=publicPhone(item.contactWhatsApp);
          const eligible=!override||override===destination;
          return <li key={item.id} className="rounded-2xl border border-border p-3 break-inside-avoid print:mb-3">
            {item.image&&<div className="mb-3 print:hidden"><MakerPhoto image={item.image} name={item.name}/></div>}
            <Link className="font-semibold text-lg" href={'/makers/'+handle+'/items/'+item.slug}>{item.name}</Link>
            <p className="mt-1 text-sm text-muted-foreground print:text-black">{item.description}</p>
            <p className="mt-2 font-semibold">{item.price===null?'Price on enquiry':formatMakerPrice(item.price)}</p>
            {eligible?<div className="mt-4 flex items-center gap-2 print:hidden">
              <button type="button" aria-label={'Decrease '+item.name+' quantity'} disabled={qty===0} onClick={()=>change(item.id,-1)} className="h-11 w-11 rounded-full border disabled:opacity-40">−</button>
              <output aria-label={item.name+' quantity'} className="w-10 text-center font-semibold tabular-nums">{qty}</output>
              <button type="button" aria-label={'Increase '+item.name+' quantity'} disabled={qty===999} onClick={()=>change(item.id,1)} className="h-11 w-11 rounded-full border disabled:opacity-40">+</button>
            </div>:<p className="mt-3 text-sm print:hidden">This item has a separate contact number; enquire directly.</p>}
            {item.enquiry&&<TrackedContact supplierId={supplierId} itemId={item.id} href={item.enquiry.href} className="mt-3 inline-flex min-h-11 items-center text-sm underline print:hidden" rel="noopener noreferrer nofollow">{item.enquiry.label}</TrackedContact>}
          </li>;
        })}
      </ul>
    </section>)}
    {!!items.length&&<section className="rounded-2xl border bg-background p-5 print:hidden" aria-label="Your order">
      <h2 className="text-xl font-semibold">Your order</h2>
      <div aria-live="polite" className="my-3 space-y-2">
        {lines.length?lines.map(line=><p key={line.id} className="flex justify-between gap-3"><span>{line.quantity} × {line.name}</span><span>{line.price===null?'Enquire':formatMakerPrice(Math.round(Number(line.price)*100)*line.quantity/100)}</span></p>):<p>Choose quantities from the menu to get started.</p>}
        {!!lines.length&&<p className="font-semibold">{total===null?'Final price to be confirmed by the vendor':'Estimated total: '+formatMakerPrice(total)}</p>}
        {!!count&&<p className="text-sm">{count} selected</p>}
      </div>
      {href?<TrackedContact supplierId={supplierId} href={href} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex min-h-12 w-full items-center justify-center rounded-full bg-brand-green-deep px-5 font-semibold text-white">Continue order on WhatsApp</TrackedContact>:<button type="button" disabled className="min-h-12 w-full rounded-full border px-5 font-semibold opacity-50">Continue order on WhatsApp</button>}
      {!destination&&<p className="mt-2 text-sm text-muted-foreground">Ordering coming soon. WhatsApp: +94 XX XXX XXXX (not yet provided). Ordering will be available when the business adds its number.</p>}
      <p className="mt-3 text-sm text-muted-foreground">The vendor confirms availability, price and pickup or delivery directly. No payment is collected here.</p>
    </section>}
  </div>;
}
