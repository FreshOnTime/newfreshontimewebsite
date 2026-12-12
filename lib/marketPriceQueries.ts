import prisma from '@/lib/prisma';
export const publicPriceReport={publishedAt:{not:null},withdrawnAt:null} as const;
export async function publishedPrices(limit=200,commodity?:string){
 return prisma.marketPriceObservation.findMany({where:{report:publicPriceReport,...(commodity?{commodity}:{})},orderBy:[{observedOn:'desc'},{report:{reportDate:'desc'}},{id:'asc'}],take:limit,select:{observedOn:true,market:true,commodity:true,variety:true,unit:true,basis:true,priceLkr:true,report:{select:{provider:true,sourceUrl:true,reportDate:true,publishedAt:true}}}});
}
export async function hasPublishedPrices(){return Boolean(await prisma.marketPriceObservation.findFirst({where:{report:publicPriceReport},select:{id:true}}));}

export async function commodities(){
 return (await prisma.marketPriceObservation.groupBy({by:['commodity'],_count:{_all:true},where:{report:publicPriceReport},orderBy:{commodity:'asc'}})).map(r=>({name:r.commodity,count:r._count._all}))
}
