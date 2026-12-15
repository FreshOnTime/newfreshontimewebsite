import {Prisma} from '@prisma/client';
import {requireAuth} from '@/lib/auth';
import {validateOrigin,checkRateLimit} from '@/lib/middleware/adminAuth';
import prisma from '@/lib/prisma';
import {publicMakerWhere,makerItemPath,formatMakerDate} from '@/lib/makers';
import {MAX_FOLLOWS,followMutation,supplierIdSchema,followingQueries,orderFeed,type FeedEntry} from '@/lib/businessFollowing';
import {rankAffinities} from '@/lib/discoveryMatching';
export const dynamic='force-dynamic';
const headers={'Cache-Control':'private, no-store'};
const reply=(body:unknown,status=200)=>Response.json(body,{status,headers});
const supplierSelect={name:true,makerHandle:true,makerTown:true} as const;
export const GET=requireAuth(async req=>{
 const userId=req.user!.userId;
 const target=new URL(req.url).searchParams.get('supplierId');
 try{
  if(target!==null){
   if(!supplierIdSchema.safeParse(target).success)return reply({error:'Invalid business.'},400);
   const row=await prisma.businessFollow.findUnique({where:{userId_supplierId:{userId,supplierId:target}},select:{supplierId:true}});
   return reply({accountId:userId,following:!!row});
  }
  const now=new Date(),where=followingQueries(userId,now);
  const [follows,publicBusinesses,items,stories,batches]=await Promise.all([
   prisma.businessFollow.findMany({where:{userId},select:{supplierId:true},orderBy:[{createdAt:'desc'},{supplierId:'asc'}],take:MAX_FOLLOWS}),
   prisma.supplier.findMany({where:{...publicMakerWhere,followers:{some:{userId}}},select:{id:true,...supplierSelect,businessType:true,businessSpecialties:true},take:MAX_FOLLOWS,orderBy:{id:'asc'}}),
   prisma.makerItem.findMany({where:where.items,select:{id:true,name:true,slug:true,createdAt:true,firstPublishedAt:true,supplier:{select:supplierSelect}},orderBy:[{firstPublishedAt:{sort:'desc',nulls:'last'}},{id:'asc'}],take:30}),
   prisma.blog.findMany({where:where.stories,select:{id:true,title:true,slug:true,publishedAt:true,supplier:{select:supplierSelect}},orderBy:[{publishedAt:'desc'},{id:'asc'}],take:30}),
   prisma.makerBatch.findMany({where:where.batches,select:{id:true,createdAt:true,readyAt:true,item:{select:{name:true,slug:true,supplier:{select:supplierSelect}}}},orderBy:[{createdAt:'desc'},{id:'asc'}],take:30}),
  ]);
  const businesses=new Map(publicBusinesses.map(b=>[b.id,{id:b.id,name:b.name,makerHandle:b.makerHandle,makerTown:b.makerTown}]));
  const types=rankAffinities(publicBusinesses.map(b=>b.businessType),4),specialties=rankAffinities(publicBusinesses.flatMap(b=>b.businessSpecialties),8);
  const recommendations=types.length||specialties.length?await prisma.supplier.findMany({where:{...publicMakerWhere,followers:{none:{userId}},AND:[{OR:[...(types.length?[{businessType:{in:types}}]:[]),...(specialties.length?[{businessSpecialties:{hasSome:specialties}}]:[])]}]},select:{id:true,name:true,makerHandle:true,makerTown:true,businessType:true,businessSpecialties:true},orderBy:[{createdAt:'desc'},{id:'asc'}],take:30}).catch(()=>[]):[];
  const recommended=recommendations.map(b=>({id:b.id,name:b.name,makerHandle:b.makerHandle,makerTown:b.makerTown,score:(types.includes(b.businessType)?2:0)+b.businessSpecialties.filter(s=>specialties.includes(s)).length})).sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id)).slice(0,6).map(({score,...b})=>({...b,reason:score>=2?'Similar business types or specialities':'A speciality you follow'}));
  const feed:FeedEntry[]=[
   ...items.map(i=>({id:'item:'+i.id,kind:'Product' as const,title:i.name,business:i.supplier.name,href:makerItemPath(i.supplier.makerHandle,i.slug),date:(i.firstPublishedAt||i.createdAt).toISOString()})),
   ...stories.flatMap(s=>s.supplier&&s.publishedAt?[{id:'story:'+s.id,kind:'Article' as const,title:s.title,business:s.supplier.name,href:'/makers/'+s.supplier.makerHandle+'/stories/'+s.slug,date:s.publishedAt.toISOString()}]:[]),
   ...batches.map(b=>({id:'batch:'+b.id,kind:'Batch' as const,title:b.item.name,business:b.item.supplier.name,href:makerItemPath(b.item.supplier.makerHandle,b.item.slug),date:b.createdAt.toISOString(),detail:'Ready '+formatMakerDate(b.readyAt)})),
  ];
  return reply({accountId:userId,businesses:follows.map(f=>({id:f.supplierId,business:businesses.get(f.supplierId)||null})),feed:orderFeed(feed),recommendations:recommended});
 }catch(error){console.error('Following read failed',error instanceof Error?error.name:'unknown');return reply({error:'Following is temporarily unavailable.'},503);}
});
export const PUT=requireAuth(async req=>{
 const userId=req.user!.userId;
 if(!validateOrigin(req))return reply({error:'Invalid request origin.'},403);
 if(!checkRateLimit('following:'+userId,60,60000))return reply({error:'Too many changes. Please retry shortly.'},429);
 const parsed=followMutation.safeParse(await req.json().catch(()=>null));
 if(!parsed.success)return reply({error:'Invalid follow request.'},400);
 const {accountId,supplierId,following}=parsed.data;
 if(accountId!==userId)return reply({error:'Your account changed. Reload and try again.'},409);
 try{
  if(!following){await prisma.businessFollow.deleteMany({where:{userId,supplierId}});return reply({accountId:userId,following:false});}
  const result=await prisma.$transaction(async tx=>{
   if(!await tx.supplier.findFirst({where:{id:supplierId,...publicMakerWhere},select:{id:true}}))return 'unavailable';
   if(await tx.businessFollow.findUnique({where:{userId_supplierId:{userId,supplierId}},select:{supplierId:true}}))return 'ok';
   if(await tx.businessFollow.count({where:{userId}})>=MAX_FOLLOWS)return 'full';
   await tx.businessFollow.createMany({data:[{userId,supplierId}],skipDuplicates:true});return 'ok';
  },{isolationLevel:Prisma.TransactionIsolationLevel.Serializable});
  if(result==='unavailable')return reply({error:'This business is not available to follow.'},404);
  if(result==='full')return reply({error:'You can follow up to 100 businesses.'},409);
  return reply({accountId:userId,following:true});
 }catch(error){
  if(error instanceof Prisma.PrismaClientKnownRequestError&&error.code==='P2034')return reply({error:'Your following list changed. Please retry.'},409);
  console.error('Following write failed',error instanceof Error?error.name:'unknown');return reply({error:'Unable to change following. Please retry.'},503);
 }
});
