import prisma from '@/lib/prisma';
import {requireAuth} from '@/lib/auth';
import {approvedGrowthSupplier,growthReply as reply} from '@/lib/growthAccess';
export const dynamic='force-dynamic';
export const GET=requireAuth(async req=>{
 const userId=req.user!.userId,now=new Date();
 try{
  if(req.user!.role==='supplier'){
   const supplier=await approvedGrowthSupplier(userId,req.user!.role);if(!supplier)return reply({error:'Approved business access required.'},403);
   const supplierId=supplier.id,since=new Date(now.getTime()-30*86400000);
   const [events,followers,requests]=await Promise.all([
    prisma.discoveryEvent.groupBy({by:['kind'],where:{supplierId,createdAt:{gte:since}},_count:{_all:true}}),
    prisma.businessFollow.count({where:{supplierId}}),
    prisma.foodRequest.count({where:{supplierId,status:'open',neededBy:{gt:now}}})
   ]);
   return reply({profileViews:events.find(e=>e.kind==='profile_view')?._count._all??0,itemViews:events.find(e=>e.kind==='item_view')?._count._all??0,contactClicks:events.find(e=>e.kind==='contact_click')?._count._all??0,followers,requests});
  }
  const [following,requests,quoted,recent]=await Promise.all([
   prisma.businessFollow.count({where:{userId}}),
   prisma.foodRequest.count({where:{userId,status:{in:['open','quoted']},neededBy:{gt:now}}}),
   prisma.foodRequest.count({where:{userId,status:'quoted',neededBy:{gt:now}}}),
   prisma.foodRequest.findMany({where:{userId},select:{id:true,title:true,status:true},orderBy:{createdAt:'desc'},take:3})
  ]);
  return reply({following,requests,quoted,recent});
 }catch{return reply({error:'Account overview temporarily unavailable.'},503);}
});
