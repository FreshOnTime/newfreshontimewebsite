import { pagePhotos } from '@/lib/pagePhotos';
import {getPageConfig} from '@/lib/sitePages';
import {nationwideArea} from '@/lib/foodDepartments';
import {redirect} from 'next/navigation';
import {foodIntent} from '@/lib/foodIntent';
import {DiscoveryDirectory,type DirectoryParams} from '@/components/discovery/Directory';
import {directoryMetadata} from '@/lib/seo';
export const dynamic='force-dynamic';
export async function generateMetadata({searchParams}:{searchParams:Promise<DirectoryParams>}){const q=await searchParams;return directoryMetadata('/discover','Discover Products, Places & Brands in Sri Lanka','Discover local products, independent makers, restaurants, cafés, businesses and stories across Sri Lanka.',{...q,area:nationwideArea(q.area??q.town),town:undefined});}
export default async function Page({searchParams}:{searchParams:Promise<DirectoryParams>}){
 const params=await searchParams;const intent=foodIntent(params.q);if(typeof params.q==='string'&&(intent.maxPrice||intent.area)){const q=new URLSearchParams();for(const key of ['kind','type','specialty','scope','dietary','sort','with'] as const){const value=params[key];if(typeof value==='string'&&value)q.set(key,value);}if(intent.q)q.set('q',intent.q);const area=nationwideArea(params.area??params.town)||intent.area;if(area)q.set('area',area);const price=params.maxPrice||intent.maxPrice;if(price)q.set('maxPrice',price);redirect('/discover?'+q.toString());}const destinations:Record<string,string>={dining:'/eat-drink',makers:'/makers',products:'/food-products',gifting:'/gifting',guides:'/guides',live:'/live'};if(params.scope==='dishes'){const q=typeof params.q==='string'?params.q.trim().slice(0,100):'';redirect('/food-atlas'+(q?'?q='+encodeURIComponent(q):''));}const destination=typeof params.scope==='string'&&Object.prototype.hasOwnProperty.call(destinations,params.scope)?destinations[params.scope]:undefined;if(destination){const q=new URLSearchParams();for(const key of ['q','area','specialty','type','kind','maxPrice','dietary','sort','with'] as const){const value=key==='area'?nationwideArea(params.area):params[key];if(typeof value==='string'&&value.trim())q.set(key,value.trim().slice(0,100));}redirect(destination+(q.toString()?'?'+q.toString():''));}
 const c=await getPageConfig('explore');
 return <DiscoveryDirectory mode="all" params={params} path="/discover" title="Discover local businesses & products" description="Discover local products, independent makers, restaurants, cafés, businesses and stories across Sri Lanka." eyebrow={c.eyebrow} photo={pagePhotos.discover}/>;
}
