import {NextResponse} from 'next/server';
import {z} from 'zod';
import prisma from '@/lib/prisma';
import {requireAdminSimple,validateOrigin} from '@/lib/middleware/adminAuth';
import {priceReportSchema,reportFingerprint,toDate} from '@/lib/marketPrices';
const noStore={'Cache-Control':'private, no-store'};
const reply=(body:unknown,status=200)=>NextResponse.json(body,{status,headers:noStore});
export const GET=requireAdminSimple(async req=>{
 const query=z.object({id:z.string().uuid().optional(),page:z.coerce.number().int().min(1).max(10000).default(1)}).safeParse(Object.fromEntries(new URL(req.url).searchParams));
 if(!query.success)return reply({error:'Invalid page'},400);
 if(query.data.id){const report=await prisma.marketPriceReport.findUnique({where:{id:query.data.id},include:{observations:{orderBy:[{observedOn:'desc'},{id:'asc'}]}}});return report?reply({report}):reply({error:'Report not found'},404);}
 const reports=await prisma.marketPriceReport.findMany({orderBy:[{createdAt:'desc'},{id:'desc'}],skip:(query.data.page-1)*20,take:20,include:{_count:{select:{observations:true}}}});
 return reply({reports,page:query.data.page});
});
export const POST=requireAdminSimple(async req=>{
 if(!validateOrigin(req))return reply({error:'Invalid origin'},403);
 const body=await req.json().catch(()=>null);
 const result=priceReportSchema.safeParse(body);
 if(!result.success)return reply({error:'Invalid report',issues:result.error.issues},400);
 const r=result.data,fingerprint=reportFingerprint(r);
 const existing=await prisma.marketPriceReport.findUnique({where:{fingerprint},select:{id:true}});
 if(existing)return reply({id:existing.id,duplicate:true});
 try{
  const report=await prisma.marketPriceReport.create({data:{provider:r.provider,sourceUrl:r.sourceUrl,reportDate:toDate(r.reportDate),fingerprint,importedBy:req.user!.userId,observations:{create:r.observations.map(o=>({...o,observedOn:toDate(o.observedOn)}))}},select:{id:true}});
  return reply({id:report.id,duplicate:false},201);
 }catch(error){
  if(error&&typeof error==='object'&&'code' in error&&error.code==='P2002'){
   const duplicate=await prisma.marketPriceReport.findUnique({where:{fingerprint},select:{id:true}});
   if(duplicate)return reply({id:duplicate.id,duplicate:true});
  }
  throw error;
 }
});
const review=z.discriminatedUnion('action',[z.object({id:z.string().uuid(),action:z.literal('publish'),sourceConfirmed:z.literal(true)}).strict(),z.object({id:z.string().uuid(),action:z.literal('withdraw'),reason:z.string().trim().min(10).max(1000)}).strict()]);
export const PATCH=requireAdminSimple(async req=>{
 if(!validateOrigin(req))return reply({error:'Invalid origin'},403);
 const r=review.safeParse(await req.json().catch(()=>null));
 if(!r.success)return reply({error:'Invalid review action'},400);
 const a=r.data;
 // Atomic guarded transition; importing a report cannot publish it.
 try{const result=a.action==='publish'?await prisma.marketPriceReport.updateMany({where:{id:a.id,publishedAt:null,withdrawnAt:null},data:{publishedAt:new Date(),reviewedBy:req.user!.userId}}):await prisma.marketPriceReport.updateMany({where:{id:a.id,publishedAt:{not:null},withdrawnAt:null},data:{withdrawnAt:new Date(),withdrawalReason:a.reason}});
 return result.count===1?reply({ok:true}):reply({error:'Report not found or review state changed'},409);
 }catch(error){if(error&&typeof error==='object'&&'code' in error&&error.code==='P2002')return reply({error:'Withdraw the existing published snapshot for this source and date before publishing a correction'},409);throw error;}
});
