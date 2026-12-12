import prisma from '@/lib/prisma';
export const publicPriceReport={publishedAt:{not:null},withdrawnAt:null} as const;
export async function publishedPrices(limit=200){
 return prisma.marketPriceObservation.findMany({where:{report:publicPriceReport},orderBy:[{observedOn:'desc'},{id:'asc'}],take:limit,select:{observedOn:true,market:true,commodity:true,variety:true,unit:true,basis:true,priceLkr:true,report:{select:{provider:true,sourceUrl:true,reportDate:true,publishedAt:true}}}});
}
export async function hasPublishedPrices(){return Boolean(await prisma.marketPriceObservation.findFirst({where:{report:publicPriceReport},select:{id:true}}));}
