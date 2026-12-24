import {sellsProducts,servicesOnlyMessage} from '@/lib/offeringModel';
import {contactSessions} from '@/lib/contactSessions';
import {processEmailOutbox} from '@/lib/services/emailOutboxService';
import {quoteAlert} from '@/lib/guestQuoteService';
import {Prisma} from '@prisma/client';
import prisma from '@/lib/prisma';
import {requireAuth} from '@/lib/auth';
import {validateOrigin,checkRateLimit} from '@/lib/middleware/adminAuth';
import {businessAction,effectiveTier,tradeLimit} from '@/lib/growthPlatform';
import {approvedGrowthSupplier,growthReply as reply} from '@/lib/growthAccess';
export const dynamic='force-dynamic';
export const GET=requireAuth(async req=>{
 const userId=req.user!.userId;
 try{
  const supplier=await approvedGrowthSupplier(userId,req.user!.role);if(!supplier)return reply({error:'Approved business access required.'},403);
  const supplierId=supplier.id,since=new Date(Date.now()-30*86400000);
  const now=new Date();
  const [sessions,trial,events,followers,saves,requests,items,plan,total,awaitingQuote,activeQuotes,selected,expired,topItems,previousEvents,received,recentSelections]=await Promise.all([
   contactSessions(supplierId,since),
   prisma.contactEnquiry.findUnique({where:{submissionId:'trial:'+supplierId},select:{status:true,createdAt:true}}),
   prisma.discoveryEvent.groupBy({by:['kind'],where:{supplierId,createdAt:{gte:since}},_count:{_all:true}}),
   prisma.businessFollow.count({where:{supplierId}}),
   supplier.makerHandle?prisma.savedDiscovery.count({where:{OR:[{href:'/makers/'+supplier.makerHandle},{href:{startsWith:'/makers/'+supplier.makerHandle+'/'}}]}}):Promise.resolve(0),
   prisma.foodRequest.findMany({where:{supplierId},select:{id:true,title:true,requirement:true,kind:true,quantity:true,budget:true,neededBy:true,status:true,quoteAmount:true,quoteTerms:true,updatedAt:true,businessLead:{select:{stage:true,notes:true,followUpAt:true,updatedAt:true}}},orderBy:{createdAt:'desc'},take:100}),
   prisma.makerItem.findMany({where:{supplierId,OR:[{published:true,moderationBlocked:false},{wholesale:{isNot:null}}]},select:{id:true,name:true,wholesale:true},take:100,orderBy:{name:'asc'}}),
   prisma.growthPlan.findUnique({where:{supplierId}}),
   prisma.foodRequest.count({where:{supplierId}}),
   prisma.foodRequest.count({where:{supplierId,status:'open',neededBy:{gt:now}}}),
   prisma.foodRequest.count({where:{supplierId,status:'quoted',neededBy:{gt:now}}}),
   prisma.foodRequest.count({where:{supplierId,status:'selected'}}),
   prisma.foodRequest.count({where:{supplierId,status:{in:['open','quoted']},neededBy:{lte:now}}}),
   prisma.discoveryEvent.groupBy({by:['itemId'],where:{supplierId,kind:'item_view',itemId:{not:null},createdAt:{gte:since},item:{published:true,moderationBlocked:false}},_count:{_all:true},orderBy:{_count:{itemId:'desc'}},take:5}),
   prisma.discoveryEvent.groupBy({by:['kind'],where:{supplierId,createdAt:{gte:new Date(since.getTime()-30*86400000),lt:since}},_count:{_all:true}}),
   prisma.foodRequest.aggregate({where:{supplierId,createdAt:{gte:since}},_count:{_all:true,quotedAt:true}}),
   prisma.foodRequest.count({where:{supplierId,createdAt:{gte:since},quotedAt:{not:null},status:'selected'}}),
  ]);
  const enquiries={received:received._count._all,quoted:received._count.quotedAt,selected:recentSelections};
  const tier=effectiveTier(plan);
  const topIds=topItems.flatMap(i=>i.itemId?[i.itemId]:[]);
  const names=await prisma.makerItem.findMany({where:{id:{in:topIds},supplierId,published:true,moderationBlocked:false},select:{id:true,name:true}});
  const intelligence={topItems:topItems.flatMap(i=>{const item=names.find(n=>n.id===i.itemId);return item?[{name:item.name,views:i._count._all}]:[]}),previousProfileViews:previousEvents.find(e=>e.kind==='profile_view')?._count._all??0,previousContactClicks:previousEvents.find(e=>e.kind==='contact_click')?._count._all??0};
  return reply({accountId:userId,sessions,trial,expiresAt:tier==="free"?null:plan?.expiresAt,enquiries,intelligence,supplier:{id:supplierId,name:supplier.name},metrics:{profileViews:events.find(e=>e.kind==='profile_view')?._count._all??0,itemViews:events.find(e=>e.kind==='item_view')?._count._all??0,contactClicks:events.find(e=>e.kind==='contact_click')?._count._all??0,followers,saves},requests,items,pipeline:{total,awaitingQuote,activeQuotes,selected,expired},tier,tradeLimit:tradeLimit(tier)});
 }catch{return reply({error:'Growth studio is temporarily unavailable.'},503);}
});
export const POST=requireAuth(async req=>{
 const userId=req.user!.userId;
 if(!validateOrigin(req))return reply({error:'Invalid request origin.'},403);
 if(!checkRateLimit('growth-business:'+userId,60,60000))return reply({error:'Too many changes.'},429);
 const parsed=businessAction.safeParse(await req.json().catch(()=>null));if(!parsed.success)return reply({error:'Check required fields.'},400);
 const d=parsed.data;if(d.accountId!==userId)return reply({error:'Account changed.'},409);
 try{
  const supplier=await approvedGrowthSupplier(userId,req.user!.role);if(!supplier)return reply({error:'Approved business access required.'},403);const supplierId=supplier.id;
  if (d.action === 'trial') {
    const [owner, plan] = await Promise.all([
      prisma.user.findFirst({where:{id:userId,supplierId,isBanned:false,isEmailVerified:true},select:{email:true}}),
      prisma.growthPlan.findUnique({where:{supplierId}}),
    ]);
    if (!owner?.email) return reply({error:'Verify your account email before requesting a trial.'},403);
    if (effectiveTier(plan) !== 'free') return reply({error:'Your business already has an active plan.'},409);
    const submissionId = 'trial:' + supplierId;
    await prisma.contactEnquiry.upsert({
      where:{submissionId},update:{},create:{
        submissionId, name:supplier.name.slice(0,100),email:owner.email,source:'producers',
        subject:'Business plan trial request • '+d.tier,
        message:'Please review the '+d.tier+' trial request for business '+supplierId+'. No billing authorised.',
      },
    });
    return reply({ok:true});
  }
  if(d.action==='lead'){
   const outcome=await prisma.$transaction(async tx=>{
    const request=await tx.foodRequest.findFirst({where:{id:d.requestId,supplierId},select:{updatedAt:true,businessLead:{select:{updatedAt:true}}}});
    if(!request||(request.businessLead?.updatedAt||request.updatedAt).toISOString()!==d.version)return false;
    const fields={stage:d.stage,notes:d.notes,followUpAt:d.followUpAt?new Date(d.followUpAt):null};
    await tx.businessRequestLead.upsert({where:{requestId:d.requestId},create:{requestId:d.requestId,...fields},update:fields});
    return true;
   },{isolationLevel:Prisma.TransactionIsolationLevel.Serializable});
   return outcome?reply({ok:true}):reply({error:'Lead changed or unavailable. Refresh before saving.'},409);
  }
  if(d.action==='quote'){
   const changed=await prisma.$transaction(async tx=>{const updated=await tx.foodRequest.updateMany({where:{id:d.requestId,supplierId,status:{in:['open','quoted']},neededBy:{gt:new Date()},updatedAt:new Date(d.version)},data:{status:'quoted',quoteAmount:d.amount,quoteTerms:d.terms,quotedAt:new Date()}});
   const mail=updated.count?await quoteAlert(tx,d.requestId):null;
   return {count:updated.count,mailId:mail?.status==='pending'?mail.id:null};
   });
   if(changed.mailId)await processEmailOutbox(1,changed.mailId).catch(()=>null);
   return changed.count?reply({ok:true}):reply({error:'Request expired or changed. Refresh before sending a quotation.'},409);
  }
  const outcome=await prisma.$transaction(async tx=>{
   const item=await tx.makerItem.findFirst({where:{id:d.itemId,supplierId},select:{id:true,published:true,moderationBlocked:true,wholesale:true,supplier:{select:{offeringModel:true}}}});if(!item)return 'missing';
   if(d.published&&item.supplier&&!sellsProducts(item.supplier))return 'services';
   if(d.published&&(!item.published||item.moderationBlocked))return 'missing';
   if(item.wholesale?.blocked&&d.published)return 'blocked';
   if(d.published&&!item.wholesale?.published){
    const tier=effectiveTier(await tx.growthPlan.findUnique({where:{supplierId}}));
    if(await tx.wholesaleListing.count({where:{published:true,item:{supplierId}}})>=tradeLimit(tier))return 'limit';
   }
   const fields={moq:d.moq,unit:d.unit,unitPrice:d.unitPrice,leadDays:d.leadDays,terms:d.terms,published:d.published};
   await tx.wholesaleListing.upsert({where:{itemId:d.itemId},create:{itemId:d.itemId,...fields},update:fields});return 'ok';
  },{isolationLevel:Prisma.TransactionIsolationLevel.Serializable});
  return outcome==='ok'?reply({ok:true}):reply({error:outcome==='services'?servicesOnlyMessage:outcome==='limit'?'Your current plan listing limit is reached.':outcome==='blocked'?'Listing restricted by FreshPick.':'Item unavailable.'},409);
 }catch{return reply({error:'Unable to save business changes. Please retry.'},503);}
});
