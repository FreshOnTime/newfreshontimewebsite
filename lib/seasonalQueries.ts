import prisma from '@/lib/prisma';
import {publicItemSelect} from '@/lib/makerQueries';
import type {SeasonalTopic} from '@/lib/seasonalDiscovery';
import {seasonalItemWhere} from '@/lib/seasonalItemWhere';
export {seasonalItemWhere} from '@/lib/seasonalItemWhere';
export async function seasonalItems(topic?:SeasonalTopic,take=8){
 return prisma.makerItem.findMany({where:seasonalItemWhere(topic),select:{...publicItemSelect,supplier:{select:{name:true,makerHandle:true,makerTown:true}}},orderBy:[{firstPublishedAt:{sort:'desc',nulls:'last'}},{id:'asc'}],take}).catch(()=>null);
}
