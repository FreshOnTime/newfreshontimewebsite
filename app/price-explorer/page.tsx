import { packLabel, perKilogram } from '@/lib/packPrice';
import Link from 'next/link';
import prisma from '@/lib/prisma';
import {publicMakerWhere,makerItemPath,formatMakerPrice} from '@/lib/makers';
import {searchTerms,containsTerm,positiveFilter} from '@/lib/discoveryMatching';
import {directoryMetadata} from '@/lib/seo';
import {splitPhotoCredit} from '@/lib/photoCredit';
export const dynamic='force-dynamic';
export async function generateMetadata({searchParams}:{searchParams:Promise<{q?:string;area?:string;maxPrice?:string}>}){return directoryMetadata('/price-explorer','Food Price Explorer Sri Lanka','Browse published food product prices by keyword, area and budget. Confirm final prices and quantities with businesses.',await searchParams);} 
export default async function Page({searchParams}:{searchParams:Promise<{compare?:string;q?:string;area?:string;maxPrice?:string}>}){
 const p=await searchParams,q=typeof p.q==='string'?p.q.trim().slice(0,100):'',area=typeof p.area==='string'?p.area.trim().slice(0,100):'',max=positiveFilter(p.maxPrice);
 const compare = p.compare === 'kg';
 const matches=q?await prisma.makerItem.findMany({where:{published:true,moderationBlocked:false,...(compare?{netGrams:{gt:0}}:{}),price:{gt:0,...(max?{lte:max}:{})},supplier:{...publicMakerWhere,...(area?{makerTown:containsTerm(area)}:{})},AND:searchTerms(q).map(t=>({OR:[{name:containsTerm(t)},{description:containsTerm(t)}]}))},select:{id:true,name:true,slug:true,kind:true,price:true,netGrams:true,description:true,supplier:{select:{name:true,makerHandle:true,makerTown:true}}},orderBy:[{price:'asc'},{id:'asc'}],take:50}).catch(()=>null):[];
 const rows = compare && matches
   ? matches.filter(i => perKilogram(i) !== null).sort((a,b) => perKilogram(a)! - perKilogram(b)!)
   : matches;
 return <div className="fp26-shell py-8 space-y-6"><header className="rounded-3xl bg-fp-charcoal p-6 text-fp-on-dark sm:p-10"><p className="text-fp-leaf font-semibold">FreshPick price explorer</p><h1 className="mt-3 font-heading text-4xl sm:text-6xl">Explore food within your budget.</h1><p className="mt-4 text-fp-on-dark-muted">Browse listed prices, not live checkout quotes. Product sizes and quantities may differ.</p></header><form className="flex flex-wrap items-end gap-3" action="/price-explorer"><label className="flex-1 min-w-[160px]">Product<input name="q" required maxLength={100} defaultValue={q} placeholder="E.g. chocolate cake" className="block w-full rounded-xl border bg-background p-3 mt-2"/></label><label>Area<input name="area" maxLength={100} defaultValue={area} className="block w-full rounded-xl border bg-background p-3 mt-2"/></label><label>Maximum price (LKR)<input name="maxPrice" type="number" min={1} max={100000000} defaultValue={max} className="block w-full rounded-xl border bg-background p-3 mt-2"/></label><label className="flex min-h-11 items-center gap-2">
   <input type="checkbox" name="compare" value="kg" defaultChecked={compare}/> Compare by price per kg
 </label>
 <button className="fp26-action">Search prices</button></form>{rows===null?<p role="alert">Prices temporarily unavailable.</p>:!q?<p>Enter a product to explore its listed prices.</p>:!rows.length?<p>No matching items with a published price.</p>:<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{rows.map(i=><article key={i.id} className="rounded-2xl border border-border p-5"><p className="text-xs text-muted-foreground">{i.kind} · {i.supplier.makerTown||'Sri Lanka'}</p><h2 className="mt-2 font-semibold text-xl"><Link href={makerItemPath(i.supplier.makerHandle,i.slug)}>{i.name}</Link></h2><p className="mt-1 text-sm">{i.supplier.name}</p><p className="mt-3 font-semibold text-xl">{i.price!==null?formatMakerPrice(i.price):'Price on request'}</p> {packLabel(i) && <p className="mt-1 font-semibold text-brand-green">{packLabel(i)}</p>}
 <p className="mt-2 text-sm line-clamp-3">{splitPhotoCredit(i.description).text}</p><Link className="mt-3 inline-block underline" href={makerItemPath(i.supplier.makerHandle,i.slug)}>Check product details</Link></article>)}</div>}<p className="text-sm text-muted-foreground"> {compare
   ? 'Up to 50 lowest priced packs with a seller-provided weight, sorted by price per kg. Maximum price applies to one pack. Check that ingredients and quality are comparable.'
   : 'Up to 50 matching offers sorted by listed price. Choose price per kg to compare packs with a declared weight.'}</p></div>;
}
