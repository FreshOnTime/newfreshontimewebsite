import prisma from '@/lib/prisma';
import {pageDefaults,validatePageConfig,type PageKey} from '@/lib/sitePageConfig';
import {refreshLegacyHomeCopy} from '@/lib/homeDiscoverySections';
export async function getPageConfig(key:PageKey){
 try{const row=await prisma.sitePageContent.findFirst({where:{key,publishedAt:{not:null}},select:{live:true,publishedAt:true}});const config=row?.publishedAt?validatePageConfig(key,row.live)||pageDefaults[key]:pageDefaults[key];return key==='home'?refreshLegacyHomeCopy(config):config;}catch(error){console.error('Site page configuration unavailable',key,error);return pageDefaults[key];}
}
