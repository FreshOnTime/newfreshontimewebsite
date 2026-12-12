import prisma from '@/lib/prisma';
import {publicItemSelect} from '@/lib/makerQueries';
import {availableBatchWhere,freshItemWhere,newBusinessWhere} from '@/lib/discoveryFreshness';

const supplierSelect={name:true,makerHandle:true,makerTown:true,businessType:true} as const;
const itemSelect={...publicItemSelect,supplier:{select:supplierSelect}} as const;
export function freshProducts(now=new Date(),take=8,skip=0){
  return prisma.makerItem.findMany({where:freshItemWhere(now),select:itemSelect,orderBy:[{firstPublishedAt:'desc'},{id:'asc'}],take,skip});
}
export function availableDrops(now=new Date(),weekendOnly=false,take=8,skip=0,filters:{area?:string;kind?:string}={}){
  return prisma.makerBatch.findMany({where:{AND:[availableBatchWhere(now,weekendOnly),{item:{...(filters.kind?{kind:filters.kind}:{}),...(filters.area?{supplier:{makerTown:{contains:filters.area,mode:'insensitive' as const}}}:{})}}]},select:{id:true,price:true,note:true,cutoff:true,readyAt:true,item:{select:itemSelect}},orderBy:[{readyAt:'asc'},{cutoff:'asc'},{id:'asc'}],take,skip});
}
export function newBusinesses(now=new Date(),take=6){
  return prisma.supplier.findMany({where:newBusinessWhere(now),select:{id:true,...supplierSelect,businessLogo:true,businessCover:true,makerBio:true},orderBy:[{createdAt:'desc'},{id:'asc'}],take});
}
