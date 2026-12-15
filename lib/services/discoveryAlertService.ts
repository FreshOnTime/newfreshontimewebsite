import {createHash} from 'node:crypto';
import {Prisma} from '@prisma/client';
import prisma from '@/lib/prisma';
import {publicMakerWhere,openBatches} from '@/lib/makers';
import {alertWindow,eligibleAlert} from '@/lib/discoveryAlertPreferences';

export function discoveryAlertId(userId:string,kind:string,id:string){
 return 'discovery-'+createHash('sha256').update(JSON.stringify([userId,kind,id])).digest('hex');
}
/** Bounded, recipient-scoped, idempotent in-app notification materialisation.
 * Runs only on authenticated inbox sync, not in a public GET or an email job.
 */
export async function syncDiscoveryAlerts(userId:string,now=new Date()){
 return prisma.$transaction(async tx=>{
  const pref=await tx.discoveryNotificationPreference.findUnique({where:{userId}});
  if(!pref||(!pref.productsSince&&!pref.articlesSince&&!pref.batchesSince))return 0;
  const follows=await tx.businessFollow.findMany({where:{userId,supplier:publicMakerWhere},select:{supplierId:true,createdAt:true},take:100});
  if(!follows.length)return 0;
  const dates=new Map(follows.map(f=>[f.supplierId,f.createdAt]));
  const supplier={...publicMakerWhere,id:{in:[...dates.keys()]}};
  const [items,stories,batches]=await Promise.all([
   pref.productsSince?tx.makerItem.findMany({where:{published:true,moderationBlocked:false,supplier,createdAt:{gte:alertWindow(pref.productsSince,now),lte:now}},select:{id:true,supplierId:true,createdAt:true},orderBy:[{createdAt:'desc'},{id:'asc'}],take:20}):[],
   pref.articlesSince?tx.blog.findMany({where:{published:true,isDeleted:false,supplier,publishedAt:{gte:alertWindow(pref.articlesSince,now),lte:now}},select:{id:true,supplierId:true,publishedAt:true},orderBy:[{publishedAt:'desc'},{id:'asc'}],take:20}):[],
   pref.batchesSince?tx.makerBatch.findMany({where:{...openBatches(now),readyAt:{gte:now},createdAt:{gte:alertWindow(pref.batchesSince,now),lte:now},item:{published:true,moderationBlocked:false,supplier}},select:{id:true,createdAt:true,item:{select:{supplierId:true}}},orderBy:[{createdAt:'desc'},{id:'asc'}],take:20}):[],
  ]);
  const rows:Prisma.NotificationCreateManyInput[]=[];
  const add=(kind:string,id:string,title:string)=>rows.push({id:discoveryAlertId(userId,kind,id),title,message:'A business you follow has shared an update. Visit your following feed to see currently available discoveries.',targetUserId:userId,type:'info',link:'/following'});
  for(const item of items)if(eligibleAlert(item.createdAt,pref.productsSince,dates.get(item.supplierId),now))add('product',item.id,'New food product');
  for(const story of stories)if(story.publishedAt&&story.supplierId&&eligibleAlert(story.publishedAt,pref.articlesSince,dates.get(story.supplierId),now))add('article',story.id,'New business article');
  for(const batch of batches)if(eligibleAlert(batch.createdAt,pref.batchesSince,dates.get(batch.item.supplierId),now))add('batch',batch.id,'New food drop');
  if(!rows.length)return 0;
  const result=await tx.notification.createMany({data:rows,skipDuplicates:true});return result.count;
 },{isolationLevel:Prisma.TransactionIsolationLevel.Serializable});
}
