import { verifyToken } from '@/lib/auth';
import { excludeTraffic } from '@/lib/discoveryAttribution';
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
 const {supplierId,prospectId,itemId,kind,session,visitor,source,whatsapp}=parsed.data;
 const accepted=()=>Response.json({ok:true},{status:202,headers:{'Cache-Control':'no-store'}});
 if(excludeTraffic(req.headers.get('user-agent')||'',null))return accepted();
 // Coarse per-process limits plus deterministic per-session/day/target deduplication.
 const ip=req.headers.get('x-forwarded-for')?.split(',')[0]?.trim()||'unknown';
 if(!checkRateLimit('growth-event:'+ip,120,60000))return Response.json({ok:false},{status:429});
 try{
  const valid=prospectId?await prisma.discoveryProspect.findFirst({where:{...publicProspectWhere,id:prospectId},select:{id:true,canonicalSupplierId:true}})
   :itemId?await prisma.makerItem.findFirst({where:{id:itemId,supplierId,published:true,moderationBlocked:false,supplier:publicMakerWhere},select:{id:true}}):await prisma.supplier.findFirst({where:{id:supplierId,...publicMakerWhere},select:{id:true}});
  if(!valid)return Response.json({ok:false},{status:404});
  const account=await verifyToken(req);
  if(account){
   const user=await prisma.user.findUnique({where:{id:account.userId},select:{role:true,secondaryRoles:true,supplierId:true}});
   const business=supplierId??('canonicalSupplierId' in valid && typeof valid.canonicalSupplierId==='string'?valid.canonicalSupplierId:null);
   if(excludeTraffic('',user,business))return accepted();
  }
  const day=new Date().toISOString().slice(0,10);
  const target=supplierId??'place:'+prospectId;
  const hash=createHash('sha256').update(JSON.stringify([session,day,target,itemId||'',kind])).digest('hex');
  const visitorHash=visitor?createHash('sha256').update('discovery:'+visitor).digest('hex'):null;
  const isWhatsApp=kind==='contact_click' && whatsapp===true;
  const data={id:hash,supplierId,prospectId,itemId,kind,dailySession:dailySessionKey(session,target,day),
   visitorHash,source,whatsapp:source||isWhatsApp?isWhatsApp:null};
  // Preserve the original contact count even if a phone click precedes WhatsApp.
  if(isWhatsApp){
   await prisma.discoveryEvent.upsert({where:{id:hash},create:data,update:{whatsapp:true}});
  }else{
   await prisma.discoveryEvent.createMany({data:[data],skipDuplicates:true});
  }
  return accepted();
 }catch{return Response.json({ok:false},{status:503});}
}
