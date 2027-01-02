import { deliverAfterCommit } from '@/lib/services/businessDelivery';
import { sponsorshipDates } from '@/lib/sponsorship';
import {activationStatus} from '@/lib/businessProgress';
import prisma from '@/lib/prisma';
import {publicMakerWhere} from '@/lib/makers';
import {requireAdminSimple,validateOrigin} from '@/lib/middleware/adminAuth';
import {adminAction} from '@/lib/growthPlatform';
import {approveClaim,ClaimError} from '@/lib/claimService';
import {growthReply as reply} from '@/lib/growthAccess';
import {adminGrowthPage,adminGrowthWindow,adminGrowthSlice} from '@/lib/adminGrowthPagination';
export const dynamic='force-dynamic';
export const GET=requireAdminSimple(async req=>{
 try{
  const query=req.nextUrl.searchParams;
  const paginated=query.has('claimsPage')||query.has('plansPage')||query.has('tradePage');
  const pages={claims:adminGrowthPage(query.get('claimsPage')),plans:adminGrowthPage(query.get('plansPage')),trade:adminGrowthPage(query.get('tradePage'))};
  const window=(page:number)=>paginated?adminGrowthWindow(page):{take:100};
  const since=new Date(Date.now()-30*86400000);
  const [claims,profiles,trade,requests,activity,requestKinds,publicBusinesses,publicItems]=await Promise.all([
   prisma.businessClaim.findMany({where:{status:'pending'},include:{prospect:{select:{name:true,sourceUrl:true}},user:{select:{email:true,firstName:true}}},orderBy:[{createdAt:'asc'},{id:'asc'}],...window(pages.claims)}),
   prisma.supplier.findMany({where:{status:'active',applicationStatus:'approved'},select:{
     id:true,name:true,growthPlan:true,sponsoredUntil:true,makerHandle:true,makerTown:true,makerPublished:true,
     makerWhatsApp:true,businessPublicPhone:true,businessPublicEmail:true,businessInstagram:true,
     businessWebsite:true,businessFacebook:true,businessTikTok:true,
     products:{where:{role:'supplier',isBanned:false},select:{id:true},take:1},
   },orderBy:[{name:'asc'},{id:'asc'}],...window(pages.plans)}),
   prisma.wholesaleListing.findMany({include:{item:{select:{name:true,supplier:{select:{name:true}}}}},orderBy:[{updatedAt:'desc'},{itemId:'asc'}],...window(pages.trade)}),
   prisma.foodRequest.groupBy({by:['status'],_count:{_all:true}}),
   prisma.discoveryEvent.groupBy({by:['kind'],where:{createdAt:{gte:since}},_count:{_all:true}}),
   prisma.foodRequest.groupBy({by:['kind'],where:{createdAt:{gte:since}},_count:{_all:true}}),
   prisma.supplier.count({where:publicMakerWhere}),
   prisma.makerItem.count({where:{published:true,moderationBlocked:false,supplier:publicMakerWhere}}),
  ]);
  const plans=profiles.map(p=>({id:p.id,name:p.name,growthPlan:p.growthPlan,sponsoredUntil:p.sponsoredUntil,readiness:activationStatus(p)}));
  const intelligence={periodDays:30,publicBusinesses,publicItems,activity:activity.map(a=>({kind:a.kind,count:a._count._all})),requestKinds:requestKinds.map(a=>({kind:a.kind,count:a._count._all}))};
  if(!paginated)return reply({claims,plans,trade,requests,intelligence});
  const c=adminGrowthSlice(claims,pages.claims),p=adminGrowthSlice(plans,pages.plans),t=adminGrowthSlice(trade,pages.trade);
  return reply({claims:c.rows,plans:p.rows,trade:t.rows,requests,intelligence,pagination:{claims:{page:c.page,more:c.more},plans:{page:p.page,more:p.more},trade:{page:t.page,more:t.more}}});
 }catch{return reply({error:'Growth operations unavailable.'},503);}
});
export const POST=requireAdminSimple(async req=>{
 if(!validateOrigin(req))return reply({error:'Invalid request origin.'},403);
 const parsed=adminAction.safeParse(await req.json().catch(()=>null));if(!parsed.success)return reply({error:'Invalid review.'},400);
 const d=parsed.data;
 try{
  const mailIds: string[] = [];
  const changed=await prisma.$transaction(async tx=>{
   if(d.action==='claim'){
    if(d.decision==='verified'){
     if(!d.confirmed)throw new ClaimError('Tick the box to confirm you verified who owns this business.',400);
     // Verifying a claim gives the owner a page in the same step.
     await approveClaim({claimId:d.id,adminId:req.user!.userId,version:d.version},tx,mailIds);
     await tx.businessClaim.update({where:{id:d.id},data:{reviewNotes:d.notes}});
    }else{
     const changed=await tx.businessClaim.updateMany({where:{id:d.id,status:'pending',updatedAt:new Date(d.version)},data:{status:d.decision,reviewNotes:d.notes}});
     if(!changed.count)return false;
     const claim=await tx.businessClaim.findUnique({where:{id:d.id},select:{prospectId:true}});
     // Nothing left to decide, so the listing leaves the "Waiting for you" queue.
     if(claim&&!await tx.businessClaim.count({where:{prospectId:claim.prospectId,status:'pending'}}))await tx.discoveryProspect.update({where:{id:claim.prospectId},data:{needsReview:false}});
    }
   }else if(d.action==='sponsor'){
    const dates = sponsorshipDates(d.expiresAt);
    if (!dates) throw new ClaimError('Choose a last day in the future for the placement.', 400);
    const changed = await tx.supplier.updateMany({
      where: { id:d.supplierId, ...(d.expiresAt ? publicMakerWhere : {}) },
      data: dates,
    });
    if (!changed.count) throw new ClaimError('This business needs a live public page before it can be sponsored.');
   }else if(d.action==='plan'){
    if(d.tier!=='free'&&(!d.expiresAt||new Date(d.expiresAt)<=new Date()))throw new ClaimError('Choose an expiry date in the future for a paid plan.',400);
    if(!await tx.supplier.findFirst({where:{id:d.supplierId,status:'active',applicationStatus:'approved'},select:{id:true}}))return false;
    const fields={tier:d.tier,expiresAt:d.tier==='free'?null:new Date(d.expiresAt!)};
    await tx.growthPlan.upsert({where:{supplierId:d.supplierId},create:{supplierId:d.supplierId,...fields},update:fields});
   }else{
    const result=await tx.wholesaleListing.updateMany({where:{itemId:d.itemId},data:{blocked:d.blocked,published:false}});if(!result.count)return false;
   }
   await tx.auditLog.create({data:{userId:req.user!.userId,action:'growth_'+d.action,resourceType:'growth_platform',resourceId:d.action==='claim'?d.id:(d.action==='plan'||d.action==='sponsor')?d.supplierId:d.itemId,after:d}});return true;
  },{timeout:20000});
  if (changed) deliverAfterCommit(mailIds);
  return changed?reply({ok:true}):reply({error:'Review conflict or missing confirmation.'},409);
 }catch(error){return error instanceof ClaimError?reply({error:error.message},error.status):reply({error:'Unable to complete review; another claim may already be verified.'},409);}
});
