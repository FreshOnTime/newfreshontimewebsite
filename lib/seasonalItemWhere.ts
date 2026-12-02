import type {Prisma} from '@prisma/client';
import {publicMakerWhere} from '@/lib/makers';
import {seasonalTopics,type SeasonalTopic} from '@/lib/seasonalDiscovery';
export function seasonalItemWhere(topic?:SeasonalTopic):Prisma.MakerItemWhereInput{
 const terms=topic?.terms||[...new Set(seasonalTopics.flatMap(t=>t.terms))];
 return {published:true,moderationBlocked:false,supplier:publicMakerWhere,OR:terms.flatMap(term=>[{name:{contains:term,mode:'insensitive' as const}},{description:{contains:term,mode:'insensitive' as const}}])};
}
