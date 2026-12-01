import prisma from '@/lib/prisma';
import {requireAdminSimple,validateOrigin} from '@/lib/middleware/adminAuth';
import {adminAction} from '@/lib/growthPlatform';
import {growthReply as reply} from '@/lib/growthAccess';
export const GET=requireAdminSimple(async()=>{
 try{
  const [claims,plans,trade,requests]=await Promise.all([
   prisma.businessClaim.findMany({where:{status:'pending'},include:{prospect:{select:{name:true,sourceUrl:true}},user:{select:{email:true,firstName:true}}},orderBy:{createdAt:'asc'},take:100}),
   prisma.supplier.findMany({where:{status:'active',applicationStatus:'approved'},select:{id:true,name:true,growthPlan:true},orderBy:{name:'asc'},take:100}),
   prisma.wholesaleListing.findMany({include:{item:{select:{name:true,supplier:{select:{name:true}}}}},orderBy:{updatedAt:'desc'},take:100}),
   prisma.foodRequest.groupBy({by:['status'],_count:{_all:true}}),
  ]);return reply({claims,plans,trade,requests});
 }catch{return reply({error:'Growth operations unavailable.'},503);}
});
export const POST=requireAdminSimple(async req=>{
 if(!validateOrigin(req))return reply({error:'Invalid request origin.'},403);
 const parsed=adminAction.safeParse(await req.json().catch(()=>null));if(!parsed.success)return reply({error:'Invalid review.'},400);
 const d=parsed.data;
 try{
  const changed=await prisma.$transaction(async tx=>{
   if(d.action==='claim'){
    if(d.decision==='verified'&&!d.confirmed)return false;
    const changed=await tx.businessClaim.updateMany({where:{id:d.id,status:'pending',updatedAt:new Date(d.version)},data:{status:d.decision,reviewNotes:d.notes}});
    if(!changed.count)return false;
   }else if(d.action==='plan'){
    if(d.tier!=='free'&&(!d.expiresAt||new Date(d.expiresAt)<=new Date()))return false;
    if(!await tx.supplier.findFirst({where:{id:d.supplierId,status:'active',applicationStatus:'approved'},select:{id:true}}))return false;
    const fields={tier:d.tier,expiresAt:d.tier==='free'?null:new Date(d.expiresAt!)};
    await tx.growthPlan.upsert({where:{supplierId:d.supplierId},create:{supplierId:d.supplierId,...fields},update:fields});
   }else{
    const result=await tx.wholesaleListing.updateMany({where:{itemId:d.itemId},data:{blocked:d.blocked,published:false}});if(!result.count)return false;
   }
   await tx.auditLog.create({data:{userId:req.user!.userId,action:'growth_'+d.action,resourceType:'growth_platform',resourceId:d.action==='claim'?d.id:d.action==='plan'?d.supplierId:d.itemId,after:d}});return true;
  });
  return changed?reply({ok:true}):reply({error:'Review conflict or missing confirmation.'},409);
 }catch{return reply({error:'Unable to complete review; another claim may already be verified.'},409);}
});
