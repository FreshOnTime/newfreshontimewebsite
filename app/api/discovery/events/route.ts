import { dailySessionKey } from '@/lib/contactSessions';
import {createHash} from 'node:crypto';
import type {NextRequest} from 'next/server';
import prisma from '@/lib/prisma';
import {publicMakerWhere} from '@/lib/makers';
import {publicProspectWhere} from '@/lib/discovery';
import {eventInput} from '@/lib/growthPlatform';
import {checkRateLimit,validateOrigin} from '@/lib/middleware/adminAuth';
export const dynamic='force-dynamic';
export async function POST(req:NextRequest){
 if(!validateOrigin(req))return Response.json({ok:false},{status:403});
 const parsed=eventInput.safeParse(await req.json().catch(()=>null));if(!parsed.success)return Response.json({ok:false},{status:400});
 const {supplierId,prospectId,itemId,kind,session}=parsed.data;
 // Coarse per-process limits plus deterministic per-session/day/target deduplication.
 const ip=req.headers.get('x-forwarded-for')?.split(',')[0]?.trim()||'unknown';
 if(!checkRateLimit('growth-event:'+ip,120,60000))return Response.json({ok:false},{status:429});
 try{
  const valid=prospectId?await prisma.discoveryProspect.findFirst({where:{...publicProspectWhere,id:prospectId},select:{id:true}})
   :itemId?await prisma.makerItem.findFirst({where:{id:itemId,supplierId,published:true,moderationBlocked:false,supplier:publicMakerWhere},select:{id:true}}):await prisma.supplier.findFirst({where:{id:supplierId,...publicMakerWhere},select:{id:true}});
  if(!valid)return Response.json({ok:false},{status:404});
  const day=new Date().toISOString().slice(0,10);
  const target=supplierId??'place:'+prospectId;
  const hash=createHash('sha256').update(JSON.stringify([session,day,target,itemId||'',kind])).digest('hex');
  await prisma.discoveryEvent.createMany({data:[{id:hash,supplierId,prospectId,itemId,kind,dailySession:dailySessionKey(session,target,day)}],skipDuplicates:true});return Response.json({ok:true},{status:202,headers:{'Cache-Control':'no-store'}});
 }catch{return Response.json({ok:false},{status:503});}
}
