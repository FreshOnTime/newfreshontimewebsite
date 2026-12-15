import {z} from 'zod';
import {Prisma} from '@prisma/client';
import prisma from '@/lib/prisma';
import {publicMakerWhere} from '@/lib/makers';
import {requireAdminSimple,validateOrigin,checkRateLimit} from '@/lib/middleware/adminAuth';
const schema=z.object({id:z.string().min(1).max(120),version:z.string().datetime(),confirmed:z.literal(true),notes:z.string().trim().min(5).max(2000),unlink:z.boolean()}).strict();
export const POST=requireAdminSimple(async req=>{
 const reply=(body:unknown,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'private, no-store'}});
 if(!validateOrigin(req))return reply({error:'Invalid origin'},403);
 if(!checkRateLimit('reconcile:'+req.user!.userId,30,60000))return reply({error:'Too many changes'},429);
 const parsed=schema.safeParse(await req.json().catch(()=>null));if(!parsed.success)return reply({error:'Confirm identity and enter evidence.'},400);
 const d=parsed.data;
 try{
  const result=await prisma.$transaction(async tx=>{
   const p=await tx.discoveryProspect.findFirst({where:{id:d.id,updatedAt:new Date(d.version)},select:{id:true,canonicalSupplierId:true,reviewStatus:true,permissionStatus:true}});
   if(!p)return false;
   let supplierId:string|null=null;
   if(!d.unlink){
    if(p.reviewStatus!=='approved'||p.permissionStatus!=='cleared')return false;
    const claim=await tx.businessClaim.findFirst({where:{prospectId:p.id,status:'verified'},select:{user:{select:{supplierId:true}}}});
    supplierId=claim?.user.supplierId||null;
    if(!supplierId||!await tx.supplier.findFirst({where:{id:supplierId,...publicMakerWhere},select:{id:true}}))return false;
   }
   const changed=await tx.discoveryProspect.updateMany({where:{id:p.id,updatedAt:new Date(d.version)},data:{canonicalSupplierId:supplierId}});
   if(!changed.count)return false;
   await tx.auditLog.create({data:{userId:req.user!.userId,action:'prospect_reconcile',resourceType:'discovery_prospect',resourceId:p.id,after:{supplierId,notes:d.notes}}});
   return true;
  },{isolationLevel:Prisma.TransactionIsolationLevel.Serializable});
  return result?reply({ok:true}):reply({error:'Record changed, or the verified claimant has no approved public business. Verify and refresh.'},409);
 }catch{return reply({error:'Unable to reconcile listing.'},503);}
});
