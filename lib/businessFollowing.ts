import {z} from 'zod';
import {publicMakerWhere,openBatches} from '@/lib/makers';
export const MAX_FOLLOWS=100;
export const supplierIdSchema=z.string().min(1).max(100).regex(/^[a-zA-Z0-9_-]+$/);
export const followMutation=z.object({accountId:z.string().min(1).max(100),supplierId:supplierIdSchema,following:z.boolean()}).strict();
export const followedPublicSupplier=(userId:string)=>({...publicMakerWhere,followers:{some:{userId}}});
export function followingQueries(userId:string,now:Date){
 const supplier=followedPublicSupplier(userId);
 return {
  items:{published:true,moderationBlocked:false,supplier},
  stories:{published:true,isDeleted:false,publishedAt:{not:null,lte:now},supplier},
  batches:{...openBatches(now),readyAt:{gte:now},item:{published:true,moderationBlocked:false,supplier}},
 };
}
export type FeedEntry={id:string;kind:'Product'|'Article'|'Batch';title:string;business:string;href:string;date:string;detail?:string};
export function orderFeed(entries:FeedEntry[],limit=30){
 return [...entries].sort((a,b)=>b.date.localeCompare(a.date)||a.id.localeCompare(b.id)).slice(0,limit);
}
