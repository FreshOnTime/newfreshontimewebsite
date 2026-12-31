import {absoluteUrl} from './config/site';
import {xmlText} from './editorialSearch';
export const verticals=['atlas','guides','locations','businesses','other'] as const;
export type Vertical=typeof verticals[number];
type Entry={url:string;lastModified?:string|Date};
export function classifySitemapPath(path:string):Vertical {
 if(/^\/food-atlas(?:\/|$)/.test(path))return 'atlas';
 if(/^\/guides(?:\/|$)/.test(path))return 'guides';
 if(/^\/locations(?:\/|$)/.test(path)||/^\/explore\/[^/]+\/[^/]+$/.test(path))return 'locations';
 if(/^\/(?:makers|places)(?:\/|$)/.test(path))return 'businesses';
 return 'other';
}
const declaration='<?xml version="1.0" encoding="UTF-8"?>\n';
export function verticalXml(entries:readonly Entry[],vertical:Vertical) {
 return declaration+'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+entries.filter(e=>classifySitemapPath(new URL(e.url).pathname)===vertical).map(e=>{
  const date=e.lastModified?new Date(e.lastModified):null;
  return '<url><loc>'+xmlText(e.url)+'</loc>'+(date&&!Number.isNaN(date.getTime())?'<lastmod>'+date.toISOString()+'</lastmod>':'')+'</url>';
 }).join('')+'</urlset>';
}
export function sitemapIndexXml(){
 return declaration+'<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+verticals.map(v=>'<sitemap><loc>'+xmlText(absoluteUrl('/sitemap-'+v+'.xml'))+'</loc></sitemap>').join('')+'</sitemapindex>';
}
export function xmlResponse(body:string){return new Response(body,{headers:{'Content-Type':'application/xml; charset=utf-8','Cache-Control':'public, max-age=300'}});}
