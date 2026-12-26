import {NextRequest,NextResponse} from 'next/server';
import {z} from 'zod';
import prisma from '@/lib/prisma';
import {requireAdminSimple,validateOrigin,checkRateLimit} from '@/lib/middleware/adminAuth';
import {Prisma} from '@prisma/client';
import {randomUUID} from 'node:crypto';
import {prospectIntake,prospectBatch,prospectKey,normalizePublicSource} from '@/lib/prospectIntake';
import {publishBlocker} from '@/lib/claimService';

const optionalLink=(value?:string)=>value?normalizePublicSource(value):null;

const query=z.object({page:z.coerce.number().int().min(1).max(100000).default(1),status:z.enum(['pending','approved','rejected']).optional(),stale:z.enum(['1']).optional(),label:z.enum(['pilot']).optional(),link:z.enum(['missing']).optional(),answer:z.enum(['waiting','claim','publish','changes','declined','none']).optional(),q:z.string().trim().max(100).optional()});
/** Filters used to work through the pilot: label, missing links, what the owner answered, and a name search. */
function pilotFilters({label,link,answer,q}:z.infer<typeof query>):Prisma.DiscoveryProspectWhereInput{
 const and:Prisma.DiscoveryProspectWhereInput[]=[];
 if(label)and.push({labels:{has:label}});
 if(link)and.push({website:null,instagram:null,facebook:null,tiktok:null});
 if(answer==='waiting')and.push({OR:[{needsReview:true},{claims:{some:{status:'pending'}}}]});
 else if(answer)and.push({ownerResponse:answer==='none'?null:answer});
 if(q)and.push({name:{contains:q,mode:'insensitive'}});
 return and.length?{AND:and}:{};
}
const review=z.object({version:z.string().datetime(),id:z.string().min(1).max(120),decision:z.enum(['pending','approved','rejected']),notes:z.string().trim().min(1).max(2000),confirmed:z.boolean()});
export const GET=requireAdminSimple(async request=>{
 const parsed=query.safeParse(Object.fromEntries(new URL(request.url).searchParams));if(!parsed.success)return NextResponse.json({error:'Invalid review filters'},{status:400});
 const {page,status,stale}=parsed.data,where:Prisma.DiscoveryProspectWhereInput={...(status?{reviewStatus:status}:{}),...(stale?{reviewStatus:'approved',reviewedAt:{lt:new Date(Date.now()-90*86400000)}}:{}),...pilotFilters(parsed.data)};
 const [records,total]=await prisma.$transaction([prisma.discoveryProspect.findMany({where,orderBy:[{name:'asc'},{id:'asc'}],skip:(page-1)*20,take:20}),prisma.discoveryProspect.count({where})]);
 return NextResponse.json({records,total,page,pages:Math.max(1,Math.ceil(total/20))},{headers:{'Cache-Control':'private, no-store'}});
});
export const PATCH=requireAdminSimple(async (request:NextRequest)=>{
 if(!validateOrigin(request))return NextResponse.json({error:'Invalid request origin'},{status:403});
 const parsed=review.safeParse(await request.json().catch(()=>null));
 if(!parsed.success)return NextResponse.json({error:'A review decision and notes are required'},{status:400});
 const {id,decision,notes,confirmed,version}=parsed.data;
 if(decision==='approved'&&!confirmed)return NextResponse.json({error:'Confirm identity, current business facts and permission to publish first'},{status:400});
 const existing=await prisma.discoveryProspect.findUnique({where:{id},select:{id:true,labels:true,consentedAt:true,ownerResponse:true,reviewStatus:true}});
 if(!existing)return NextResponse.json({error:'Prospect not found'},{status:404});
 const blocker=decision==='approved'?publishBlocker(existing):null;
 if(blocker)return NextResponse.json({error:blocker},{status:409});
 const result=await prisma.discoveryProspect.updateMany({where:{id,updatedAt:new Date(version)},data:{reviewStatus:decision,permissionStatus:decision==='approved'?'cleared':decision==='rejected'?'denied':'not_assessed',reviewNotes:notes,reviewedAt:new Date()}});
 if(result.count!==1)return NextResponse.json({error:'Listing changed. Refresh before reviewing again.'},{status:409});
 const record=await prisma.discoveryProspect.findUniqueOrThrow({where:{id}});
 return NextResponse.json({record},{headers:{'Cache-Control':'private, no-store'}});
});

/** Admin-only review intake. Never fetch external URLs or publish automatically. */
export const POST=requireAdminSimple(async request=>{
 const headers={'Cache-Control':'private, no-store'};
 const respond=(body:unknown,status=200)=>NextResponse.json(body,{status,headers});
 if(!validateOrigin(request))return respond({error:'Invalid request origin'},403);
 if(!checkRateLimit('prospect-intake:'+request.user!.userId,30,60000))return respond({error:'Too many submissions'},429);
 const parsed=prospectIntake.safeParse(await request.json().catch(()=>null));
 if(!parsed.success)return respond({error:'Provide a valid business name, category, area, HTTPS source and review notes.'},400);
 const d=parsed.data;
 try{
  const result=await prisma.$transaction(async tx=>{
   const duplicate=await tx.discoveryProspect.findFirst({where:{name:{equals:d.name,mode:'insensitive'},area:{equals:d.area,mode:'insensitive'}},select:{id:true}});
   const registered=await tx.supplier.findFirst({where:{name:{equals:d.name,mode:'insensitive'},OR:[{makerTown:{equals:d.area,mode:'insensitive'}},{city:{equals:d.area,mode:'insensitive'}}]},select:{id:true}});
   if(duplicate||registered)return null;
   const record=await tx.discoveryProspect.create({data:{id:randomUUID(),name:d.name,category:d.category,area:d.area,products:d.products||null,sourceUrl:normalizePublicSource(d.sourceUrl),website:optionalLink(d.website),instagram:optionalLink(d.instagram),facebook:optionalLink(d.facebook),reviewNotes:d.notes,reviewStatus:'pending',permissionStatus:'not_assessed'},select:{id:true}});
   await tx.auditLog.create({data:{userId:request.user!.userId,action:'prospect_intake',resourceType:'discovery_prospect',resourceId:record.id}});
   return record;
  },{isolationLevel:Prisma.TransactionIsolationLevel.Serializable});
  return result?respond({id:result.id,status:'pending'},201):respond({error:'A business with this name and area already exists. Review the existing record first.'},409);
 }catch{return respond({error:'Unable to submit listing. Refresh and retry.'},503);}
});

export const PUT=requireAdminSimple(async request=>{
 const reply=(body:unknown,status=200)=>NextResponse.json(body,{status,headers:{'Cache-Control':'private, no-store'}});
 if(!validateOrigin(request))return reply({error:'Invalid request origin'},403);
 if(!checkRateLimit('prospect-batch:'+request.user!.userId,5,60000))return reply({error:'Too many imports'},429);
 const parsed=prospectBatch.safeParse(await request.json().catch(()=>null));if(!parsed.success)return reply({error:'Import must contain 1–50 valid rows.'},400);
 try{
  const result=await prisma.$transaction(async tx=>{
   const seen=new Set<string>();const created:string[]=[],skipped:{row:number;reason:string}[]=[];
   for(const [i,d] of parsed.data.rows.entries()){
    const key=prospectKey(d.name,d.area);
    if(seen.has(key)){skipped.push({row:i+1,reason:'Duplicate in file'});continue;}seen.add(key);
    const [prospect,supplier]=await Promise.all([
     tx.discoveryProspect.findFirst({where:{name:{equals:d.name,mode:'insensitive'},area:{equals:d.area,mode:'insensitive'}},select:{id:true}}),
     tx.supplier.findFirst({where:{name:{equals:d.name,mode:'insensitive'},OR:[{makerTown:{equals:d.area,mode:'insensitive'}},{city:{equals:d.area,mode:'insensitive'}}]},select:{id:true}})
    ]);
    if(prospect||supplier){skipped.push({row:i+1,reason:'Existing business with this name and area'});continue;}
    const row=await tx.discoveryProspect.create({data:{id:randomUUID(),name:d.name,category:d.category,area:d.area,products:d.products||null,sourceUrl:normalizePublicSource(d.sourceUrl),website:optionalLink(d.website),instagram:optionalLink(d.instagram),facebook:optionalLink(d.facebook),reviewNotes:d.notes,reviewStatus:'pending',permissionStatus:'not_assessed'},select:{id:true}});
    created.push(row.id);
   }
   await tx.auditLog.create({data:{userId:request.user!.userId,action:'prospect_batch_intake',resourceType:'discovery_prospect',after:{created,skipped}}});
   return {created:created.length,skipped};
  },{isolationLevel:Prisma.TransactionIsolationLevel.Serializable,timeout:20000});
  return reply(result,201);
 }catch{return reply({error:'Import failed; no partial changes were committed. Retry after refreshing.'},503);}
});
