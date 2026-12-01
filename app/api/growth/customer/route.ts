import {Prisma} from '@prisma/client';
import prisma from '@/lib/prisma';
import {requireAuth} from '@/lib/auth';
import {validateOrigin,checkRateLimit} from '@/lib/middleware/adminAuth';
import {publicMakerWhere} from '@/lib/makers';
import {publicProspectWhere} from '@/lib/discovery';
import {customerAction,validNeededBy} from '@/lib/growthPlatform';
import {growthReply as reply} from '@/lib/growthAccess';
export const dynamic='force-dynamic';
export const GET=requireAuth(async req=>{
 const userId=req.user!.userId;
 try{
  const [requests,claims]=await Promise.all([
   prisma.foodRequest.findMany({where:{userId},include:{supplier:{select:{name:true,makerHandle:true}}},orderBy:{createdAt:'desc'},take:100}),
   prisma.businessClaim.findMany({where:{userId},select:{id:true,status:true,createdAt:true,prospect:{select:{name:true}}},orderBy:{createdAt:'desc'},take:100})
  ]);return reply({accountId:userId,requests,claims});
 }catch{return reply({error:'Account growth tools unavailable.'},503);}
});
export const POST=requireAuth(async req=>{
 const userId=req.user!.userId;
 if(!validateOrigin(req))return reply({error:'Invalid request origin.'},403);
 if(!checkRateLimit('growth-customer:'+userId,20,60000))return reply({error:'Too many changes.'},429);
 const parsed=customerAction.safeParse(await req.json().catch(()=>null));if(!parsed.success)return reply({error:'Check the required fields and values.'},400);
 const d=parsed.data;if(d.accountId!==userId)return reply({error:'Account changed.'},409);
 try{
  if(d.action==='claim'){
   if(!await prisma.discoveryProspect.findFirst({where:{id:d.prospectId,...publicProspectWhere},select:{id:true}}))return reply({error:'Listing unavailable.'},404);
   const claim=await prisma.businessClaim.upsert({where:{userId_prospectId:{userId,prospectId:d.prospectId}},create:{userId,prospectId:d.prospectId,evidence:d.evidence},update:{},select:{status:true}});
   return reply({ok:true,status:claim.status});
  }
  if(d.action==='request'){
   if(!validNeededBy(d.neededBy))return reply({error:'Choose a future requirement date within one year.'},400);
   const result=await prisma.$transaction(async tx=>{
    if(!await tx.supplier.findFirst({where:{id:d.supplierId,...publicMakerWhere},select:{id:true}}))return 'unavailable';
    if(await tx.foodRequest.count({where:{userId,status:{in:['open','quoted']}}})>=20)return 'full';
    await tx.foodRequest.create({data:{userId,supplierId:d.supplierId,title:d.title,requirement:d.requirement,kind:d.kind,quantity:d.quantity,budget:d.budget,neededBy:new Date(d.neededBy)}});return 'ok';
   },{isolationLevel:Prisma.TransactionIsolationLevel.Serializable});
   return result==='ok'?reply({ok:true},201):reply({error:result==='full'?'Close an existing request first.':'Business unavailable.'},409);
  }
  const changed=await prisma.foodRequest.updateMany({where:{id:d.requestId,userId,status:d.action==='select'?'quoted':{not:'closed'},...(d.action==='select'?{neededBy:{gt:new Date()}}:{})},data:{status:d.action==='select'?'selected':'closed'}});
  return changed.count?reply({ok:true}):reply({error:'Request unavailable or already changed.'},409);
 }catch{return reply({error:'Unable to complete request. Please retry.'},503);}
});
