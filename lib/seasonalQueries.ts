import type {Prisma} from '@prisma/client';
import prisma from '@/lib/prisma';
import {publicMakerWhere} from '@/lib/makers';
import {publicItemSelect} from '@/lib/makerQueries';
import {seasonalTopics,type SeasonalTopic} from '@/lib/seasonalDiscovery';
export function seasonalItemWhere(topic?:SeasonalTopic):Prisma.MakerItemWhereInput{
 const terms=topic?.terms||[...new Set(seasonalTopics.flatMap(t=>t.terms))];
 return {published:true,moderationBlocked:false,supplier:publicMakerWhere,OR:terms.flatMap(term=>[{name:{contains:term,mode:'insensitive' as const}},{description:{contains:term,mode:'insensitive' as const}}])};
}
export async function seasonalItems(topic?:SeasonalTopic,take=8){
 return prisma.makerItem.findMany({where:seasonalItemWhere(topic),select:{...publicItemSelect,supplier:{select:{name:true,makerHandle:true,makerTown:true}}},orderBy:[{firstPublishedAt:{sort:'desc',nulls:'last'}},{id:'asc'}],take}).catch(()=>null);
}
