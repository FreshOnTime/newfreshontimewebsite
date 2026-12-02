import {Prisma} from '@prisma/client';
import prisma from '@/lib/prisma';
import {requireAuth} from '@/lib/auth';
import {validateOrigin,checkRateLimit} from '@/lib/middleware/adminAuth';
import {publicMakerWhere} from '@/lib/makers';
import {publicProspectWhere} from '@/lib/discovery';
import {customerAction,validNeededBy,activeRequestWhere,quoteSelectionWhere} from '@/lib/growthPlatform';
import {growthReply as reply} from '@/lib/growthAccess';
export const dynamic='force-dynamic';
export const GET=requireAuth(async req=>{
 const userId=req.user!.userId;
 try{
  const [requests,claims]=await Promise.all([
   prisma.foodRequest.findMany({where:{userId},include:{supplier:{select:{name:true,makerHandle:true}}},orderBy:{createdAt:'desc'},take:100}),
   prisma.businessClaim.findMany({where:{userId},select:{id:true,status:true,createdAt:true,prospectId:true,prospect:{select:{name:true}}},orderBy:{createdAt:'desc'},take:100})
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
   const result=await prisma.$transaction(async tx=>{
    if(await tx.businessClaim.findFirst({where:{prospectId:d.prospectId,status:'verified'},select:{id:true}}))return 'verified';
    const existing=await tx.businessClaim.findUnique({where:{userId_prospectId:{userId,prospectId:d.prospectId}},select:{id:true,status:true}});
    if(!existing){await tx.businessClaim.create({data:{userId,prospectId:d.prospectId,evidence:d.evidence}});return 'pending';}
    if(existing.status!=='rejected')return 'pending';
    const changed=await tx.businessClaim.updateMany({where:{id:existing.id,userId,status:'rejected'},data:{evidence:d.evidence,status:'pending',reviewNotes:''}});
    return changed.count?'pending':'conflict';
   },{isolationLevel:Prisma.TransactionIsolationLevel.Serializable});
   return result==='pending'?reply({ok:true,status:result}):reply({error:result==='verified'?'This listing already has verified ownership. Contact support for a dispute.':'Claim changed. Refresh and retry.'},409);
  }
  if(d.action==='requestMultiple'){
   if(!validNeededBy(d.neededBy))return reply({error:'Choose a future requirement date within one year.'},400);
   const result=await prisma.$transaction(async tx=>{
    const owner=await tx.user.findUnique({where:{id:userId},select:{supplier:{select:{id:true}}}});
    if(owner?.supplier&&d.supplierIds.includes(owner.supplier.id))return 'self';
    const eligible=await tx.supplier.count({where:{...publicMakerWhere,id:{in:d.supplierIds}}});
    if(eligible!==d.supplierIds.length)return 'unavailable';
    const active=await tx.foodRequest.count({where:{userId,...activeRequestWhere(new Date())}});
    if(active+d.supplierIds.length>20)return 'full';
    await tx.foodRequest.createMany({data:d.supplierIds.map(supplierId=>({userId,supplierId,title:d.title,requirement:d.requirement,kind:d.kind,quantity:d.quantity,budget:d.budget,neededBy:new Date(d.neededBy)}))});
    return 'ok';
   },{isolationLevel:Prisma.TransactionIsolationLevel.Serializable});
   return result==='ok'?reply({ok:true},201):reply({error:result==='full'?'Close existing active requests first.':result==='self'?'Remove your own business from the selection.':'At least one business is unavailable. Refresh the list.'},409);
  }
  if(d.action==='request'){
   if(!validNeededBy(d.neededBy))return reply({error:'Choose a future requirement date within one year.'},400);
   const result=await prisma.$transaction(async tx=>{
    if(!await tx.supplier.findFirst({where:{id:d.supplierId,...publicMakerWhere},select:{id:true}}))return 'unavailable';
    if(d.supplierId===(await tx.user.findUnique({where:{id:userId},select:{supplier:{select:{id:true}}}}))?.supplier?.id)return 'self';
    if(await tx.foodRequest.count({where:{userId,...activeRequestWhere(new Date())}})>=20)return 'full';
    let requirement=d.requirement;
    if(d.itemId){
     if(d.kind!=='wholesale')return 'item';
     const listing=await tx.wholesaleListing.findFirst({where:{itemId:d.itemId,published:true,blocked:false,item:{supplierId:d.supplierId,published:true,moderationBlocked:false,supplier:publicMakerWhere}},select:{moq:true,unit:true,unitPrice:true,leadDays:true,item:{select:{name:true}}}});
     if(!listing||d.quantity<listing.moq)return 'item';
     if(new Date(d.neededBy).getTime()<Date.now()+listing.leadDays*86400000)return 'lead';
     requirement=['Wholesale offering: '+listing.item.name,'Minimum: '+listing.moq+' '+listing.unit,'Indicative unit price: '+(listing.unitPrice===null?'on request':'LKR '+listing.unitPrice),'Lead time: '+listing.leadDays+' day(s)','',d.requirement].join('\n');
    }
    await tx.foodRequest.create({data:{userId,supplierId:d.supplierId,title:d.title,requirement,kind:d.kind,quantity:d.quantity,budget:d.budget,neededBy:new Date(d.neededBy)}});return 'ok';
   },{isolationLevel:Prisma.TransactionIsolationLevel.Serializable});
   return result==='ok'?reply({ok:true},201):reply({error:result==='full'?'Close an existing active request first.':result==='self'?'You cannot request a quotation from your own business.':result==='item'?'Offering unavailable or quantity below its current minimum.':result==='lead'?'Choose a date that allows the offering’s lead time.':'Business unavailable.'},409);
  }
  const changed=await prisma.foodRequest.updateMany({where:d.action==='select'?{...quoteSelectionWhere(userId,d,new Date()),supplier:publicMakerWhere}:{id:d.requestId,userId,status:{not:'closed'}},data:{status:d.action==='select'?'selected':'closed'}});
  return changed.count?reply({ok:true}):reply({error:'Request expired, unavailable or quotation changed. Refresh to review the current terms.'},409);
 }catch{return reply({error:'Unable to complete request. Please retry.'},503);}
});
