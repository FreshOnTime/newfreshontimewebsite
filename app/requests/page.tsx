import { EditorialHeader } from '@/components/discovery/Editorial';
import Link from 'next/link';
import prisma from '@/lib/prisma';
import {publicMakerWhere} from '@/lib/makers';
import {privateMetadata} from '@/lib/seo';
import {id} from '@/lib/growthPlatform';
import {GrowthCustomer} from '@/components/discovery/GrowthWorkspace';
export const dynamic='force-dynamic';
export const metadata={...privateMetadata,title:'Food requests'};
export default async function RequestsPage({searchParams}:{searchParams:Promise<{supplier?:string;kind?:string;item?:string;q?:string}>}){
 const p=await searchParams;
 const selected=id.safeParse(p.supplier).success?p.supplier as string:'',item=id.safeParse(p.item).success?p.item as string:'';
 const q=typeof p.q==='string'?p.q.trim().slice(0,100):'';
 const result=await (async()=>{
  const [businesses,chosen,offering]=await Promise.all([
   prisma.supplier.findMany({where:{...publicMakerWhere,...(q?{name:{contains:q,mode:'insensitive' as const}}:{})},select:{id:true,name:true,makerTown:true},orderBy:[{name:'asc'},{id:'asc'}],take:200}),
   selected?prisma.supplier.findFirst({where:{id:selected,...publicMakerWhere},select:{id:true,name:true,makerTown:true}}):null,
   item&&selected?prisma.wholesaleListing.findFirst({where:{itemId:item,published:true,blocked:false,item:{supplierId:selected,published:true,moderationBlocked:false,supplier:publicMakerWhere}},select:{itemId:true,moq:true,unit:true,unitPrice:true,leadDays:true,item:{select:{name:true}}}}):null
  ]);
  return {businesses:chosen&&!businesses.some(b=>b.id===chosen.id)?[chosen,...businesses]:businesses,offering:offering?{id:offering.itemId,name:offering.item.name,moq:offering.moq,unit:offering.unit,unitPrice:offering.unitPrice,leadDays:offering.leadDays}:null};
 })().catch(()=>null);
 const redirect='/requests?'+new URLSearchParams({...(selected?{supplier:selected}:{}),...(p.kind==='wholesale'?{kind:'wholesale'}:{}),...(item?{item}:{}),...(q?{q}:{})}).toString();
 return <div className="fp26-shell pb-10 fp-growth-page"><EditorialHeader eyebrow="Your account" title="Food requests" description="Manage requirements and quotations in one place."/>{!item&&<section className="fp-growth-panel mb-4 p-5"><h2 className="text-xl font-semibold">Need a quote without an account?</h2><Link className="fp26-textlink" href={'/requests/guest'+(selected?'?supplier='+encodeURIComponent(selected):'')}>Find businesses or check guest replies</Link></section>}{!result?<div className="fp-growth-panel p-5" role="alert">The business directory is temporarily unavailable. <Link className="underline" href={redirect}>Retry</Link></div>:<>{item&&!result.offering&&<div role="alert" className="fp-growth-panel p-4 mb-4">This wholesale offering is no longer available. <Link className="underline" href="/trade">Return to trade</Link></div>}{!item&&<form action="/requests" className="fp-growth-panel p-4 mb-4 flex flex-wrap items-end gap-3"><label className="flex-1 min-w-0 text-sm">Find a business<input className="block border rounded-lg p-3 w-full mt-1" name="q" defaultValue={q} maxLength={100} placeholder="Business name"/></label>{p.kind==='wholesale'&&<input type="hidden" name="kind" value="wholesale"/>}<button className="fp-growth-action px-4" type="submit">Find</button></form>}<GrowthCustomer key={redirect} mode="requests" businesses={result.businesses} selected={selected} wholesale={p.kind==='wholesale'} offering={result.offering} unavailable={!!item&&!result.offering} redirect={redirect}/></>}</div>;
}
