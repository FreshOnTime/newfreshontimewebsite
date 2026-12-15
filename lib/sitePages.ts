import prisma from '@/lib/prisma';
import {pageDefaults,validatePageConfig,type PageKey} from '@/lib/sitePageConfig';
export async function getPageConfig(key:PageKey){
 try{const row=await prisma.sitePageContent.findFirst({where:{key,publishedAt:{not:null}},select:{live:true,publishedAt:true}});const config=row?.publishedAt?validatePageConfig(key,row.live)||pageDefaults[key]:pageDefaults[key];if(key==='home'&&config.title==='What are you craving today?'){const defaults=pageDefaults.home;return {...config,title:defaults.title,eyebrow:defaults.eyebrow,description:defaults.description,seoTitle:defaults.seoTitle,seoDescription:defaults.seoDescription};}if((key==='brands'&&config.title==='Local food brands & makers')||(key==='products'&&config.title==='Food products')||(key==='explore'&&config.title==='Explore food categories'))return pageDefaults[key];return config;}catch(error){console.error('Site page configuration unavailable',key,error);return pageDefaults[key];}
}
