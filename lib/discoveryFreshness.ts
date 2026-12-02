import type {Prisma} from '@prisma/client';
import {publicMakerWhere,openBatches} from './makers';
import {venueOnlyTypes} from './businessTypes';

const DAY=86400000;
const LK_OFFSET=330*60000;
export function weekendWindow(now:Date){
  // Derive calendar boundaries from Colombo time, independent of server timezone.
  const local=new Date(now.getTime()+LK_OFFSET);
  const midnight=Date.UTC(local.getUTCFullYear(),local.getUTCMonth(),local.getUTCDate())-LK_OFFSET;
  const weekday=local.getUTCDay();
  const start=new Date(midnight+(weekday===0?-1:6-weekday)*DAY);
  return {start,end:new Date(start.getTime()+2*DAY)};
}
export const publicDiscoveryItemWhere={
  published:true,moderationBlocked:false,supplier:publicMakerWhere,
  OR:[{supplier:{businessType:{notIn:[...venueOnlyTypes]}}},{kind:'Food gifts'}]
} satisfies Prisma.MakerItemWhereInput;
export function freshItemWhere(now:Date):Prisma.MakerItemWhereInput{
  return {...publicDiscoveryItemWhere,firstPublishedAt:{gte:new Date(now.getTime()-7*DAY),lte:now}};
}
export function availableBatchWhere(now:Date,weekendOnly=false):Prisma.MakerBatchWhereInput{
  const {start,end}=weekendWindow(now);
  return {...openBatches(now),item:publicDiscoveryItemWhere,readyAt:{gte:weekendOnly&&start>now?start:now,...(weekendOnly?{lt:end}:{})}};
}
export function newBusinessWhere(now:Date):Prisma.SupplierWhereInput{
  return {...publicMakerWhere,createdAt:{gte:new Date(now.getTime()-30*DAY),lte:now}};
}
