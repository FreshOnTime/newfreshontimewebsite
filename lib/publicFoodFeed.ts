import {nationwideArea} from '@/lib/foodDepartments';
import type {Prisma} from '@prisma/client';
import prisma from '@/lib/prisma';
import {publicMakerWhere,makerItemPath,formatMakerDate,formatMakerPrice} from '@/lib/makers';
import {availableBatchWhere} from '@/lib/discoveryFreshness';
import {publishedContentWhere,contentPath} from '@/lib/discoveryContent';
import {splitPhotoCredit} from '@/lib/photoCredit';
export const feedKinds=['Product','Business story','Drop','Guide & culture'] as const;
export type PublicFeedKind=typeof feedKinds[number];
export type PublicFeedEntry={id:string;kind:PublicFeedKind;title:string;body:string;href:string;date:string;business:string;area:string};
export function sortPublicFeed(entries:PublicFeedEntry[],limit=60){
 return [...entries].sort((a,b)=>b.date.localeCompare(a.date)||a.id.localeCompare(b.id)).slice(0,limit);
}
const summary=(s:string|null|undefined)=>(s||'').slice(0,280);
export async function readPublicFoodFeed(now=new Date(),filters:{kind?:PublicFeedKind|'';area?:string;page?:number}={}){
 const area=nationwideArea(filters.area),kind=filters.kind||'',page=Math.max(1,Math.min(100,Math.trunc(filters.page||1))),size=24,take=page*size+1;
 const supplier={...publicMakerWhere,...(area?{makerTown:{contains:area,mode:'insensitive' as const}}:{})} satisfies Prisma.SupplierWhereInput;
 const include=(k:PublicFeedKind)=>!kind||kind===k;
 const since=new Date(now.getTime()-7*86400000);
 const results=await Promise.allSettled([
  include('Product')?prisma.makerItem.findMany({where:{published:true,moderationBlocked:false,firstPublishedAt:{gte:since,lte:now},supplier},select:{id:true,name:true,slug:true,description:true,firstPublishedAt:true,supplier:{select:{name:true,makerHandle:true,makerTown:true}}},orderBy:[{firstPublishedAt:'desc'},{id:'asc'}],take}):Promise.resolve([]),
  include('Business story')?prisma.blog.findMany({where:{published:true,isDeleted:false,publishedAt:{gte:since,lte:now},supplier},select:{id:true,title:true,excerpt:true,slug:true,publishedAt:true,supplier:{select:{name:true,makerHandle:true,makerTown:true}}},orderBy:[{publishedAt:'desc'},{id:'asc'}],take}):Promise.resolve([]),
  include('Drop')?prisma.makerBatch.findMany({where:{AND:[availableBatchWhere(now),{item:{supplier}}]},select:{id:true,note:true,price:true,readyAt:true,cutoff:true,createdAt:true,item:{select:{name:true,slug:true,supplier:{select:{name:true,makerHandle:true,makerTown:true}}}}},orderBy:[{createdAt:'desc'},{id:'asc'}],take}):Promise.resolve([]),
  include('Guide & culture')?prisma.discoveryContent.findMany({where:{...publishedContentWhere,kind:{in:['guide','dish','tradition']},publishedAt:{gte:since,lte:now},...(area?{location:{contains:area,mode:'insensitive' as const}}:{})},select:{kind:true,slug:true,title:true,summary:true,publishedAt:true,location:true},orderBy:[{publishedAt:'desc'},{slug:'asc'}],take}):Promise.resolve([])
 ] as const);
 const [items,stories,batches,content]=results;
 const entries:PublicFeedEntry[]=[
  ...(items.status==='fulfilled'?items.value.flatMap(i=>i.firstPublishedAt&&i.supplier.makerHandle?[{id:'item:'+i.id,kind:'Product' as const,title:i.name,body:summary(splitPhotoCredit(i.description).text),href:makerItemPath(i.supplier.makerHandle,i.slug),date:i.firstPublishedAt.toISOString(),business:i.supplier.name,area:i.supplier.makerTown||''}]:[]):[]),
  ...(stories.status==='fulfilled'?stories.value.flatMap(s=>s.publishedAt&&s.supplier?.makerHandle?[{id:'story:'+s.id,kind:'Business story' as const,title:s.title,body:summary(s.excerpt),href:'/makers/'+s.supplier.makerHandle+'/stories/'+s.slug,date:s.publishedAt.toISOString(),business:s.supplier.name,area:s.supplier.makerTown||''}]:[]):[]),
  ...(batches.status==='fulfilled'?batches.value.flatMap(b=>b.item.supplier.makerHandle?[{id:'drop:'+b.id,kind:'Drop' as const,title:b.item.name,body:formatMakerPrice(b.price)+' · Ready '+formatMakerDate(b.readyAt)+' · Enquire by '+formatMakerDate(b.cutoff)+'. '+summary(b.note),href:makerItemPath(b.item.supplier.makerHandle,b.item.slug),date:b.createdAt.toISOString(),business:b.item.supplier.name,area:b.item.supplier.makerTown||''}]:[]):[]),
  ...(content.status==='fulfilled'?content.value.flatMap(c=>c.publishedAt?[{id:c.kind+':'+c.slug,kind:'Guide & culture' as const,title:c.title,body:summary(c.summary),href:contentPath(c.kind,c.slug),date:c.publishedAt.toISOString(),business:'FreshPick editorial',area:c.location}]:[]):[])
 ];
 const ordered=sortPublicFeed(entries,take);
 return {entries:ordered.slice((page-1)*size,page*size),more:page<100&&ordered.length>page*size,partial:results.some(r=>r.status==='rejected'),page};
}
