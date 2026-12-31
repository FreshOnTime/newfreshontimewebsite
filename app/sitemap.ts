import {pricePath} from '@/lib/foodMath';import {commodities} from '@/lib/marketPriceQueries';
import {hasPublishedPrices} from '@/lib/marketPriceQueries';
import {breakfastTrailPath} from '@/lib/breakfastTrail';
import {seasonalPaths} from '@/lib/seasonalDiscovery';
import {locationGuides} from '@/lib/searchDiscovery';
import {foodDepartments,departmentPath} from '@/lib/foodDepartments';
import {contentPath,publishedContentWhere} from '@/lib/discoveryContent';
import { fieldNotes, notePath } from '@/lib/fieldNotes';
import type { MetadataRoute } from 'next';
import prisma from '@/lib/prisma';
import { directoryProspectWhere } from '@/lib/discovery';
import { townPages } from '@/lib/townPages';
import { makerDestinations } from '@/lib/makerDestinations';
import { makerItemPath, publicMakerWhere } from '@/lib/makers';
import { isPublicSitemapPath } from '@/lib/sitemapPaths';
import { absoluteUrl } from '@/lib/config/site';
import { publishedJournalWhere } from '@/lib/journalService';
import { editorialGuides, guidePath } from '@/lib/editorialGuides';

export const dynamic = 'force-dynamic';
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Keep healthy sitemap sources available during a partial schema rollout.
  // A total database failure should still fail rather than replace the live index.
  let failedSources = 0;
  const source = async <T,>(name: string, query: () => PromiseLike<T[]> | T[]): Promise<T[]> => {
    try {
      return await query();
    } catch {
      failedSources++;
      console.error('Sitemap source unavailable:', name);
      return [];
    }
  };
  const [makers, items, stories, journal, managedGuides, prospects, content, towns] = await Promise.all([
    source('makers', () => prisma.supplier.findMany({ where: publicMakerWhere, select: { makerHandle:true,updatedAt:true } })),
    source('items', () => prisma.makerItem.findMany({ where:{published:true,moderationBlocked:false, supplier:publicMakerWhere}, select:{slug:true,updatedAt:true,supplier:{select:{makerHandle:true}}} })),
    source('stories', () => prisma.blog.findMany({ where:{published:true,isDeleted:false,supplier:publicMakerWhere}, select:{slug:true,updatedAt:true,supplier:{select:{makerHandle:true}}} })),
    source('journal', () => prisma.blog.findMany({ where:publishedJournalWhere, select:{slug:true,updatedAt:true} })),
    source('managed guides', () => prisma.blog.findMany({ where:{slug:{in:editorialGuides.map(g=>g.slug)}}, select:{slug:true} })),
    source('prospects', () => prisma.discoveryProspect.findMany({where:directoryProspectWhere,select:{id:true,updatedAt:true}})),
    source('discovery content', () => prisma.discoveryContent.findMany({where:publishedContentWhere,select:{kind:true,slug:true,updatedAt:true,endsAt:true}}).then(rows=>rows.filter(row=>row.kind!=='event'||!row.endsAt||row.endsAt>new Date()))),
    source('town pages', townPages),
  ]);
  if (failedSources === 8) throw new Error('All dynamic sitemap sources unavailable');
  const managed = new Set(managedGuides.map(row=>row.slug));
  const paths = [breakfastTrailPath,...seasonalPaths,'/fresh','/drops','/newsletter','/countries','/explore','/site-map','/editorial-policy',...locationGuides.map(l=>l.path),...foodDepartments.map(d=>departmentPath(d.slug)),...towns.map(t=>t.path),...content.map(c=>contentPath(c.kind,c.slug)),...fieldNotes.map(notePath), ...makerDestinations.filter(([path])=>path!=='/refund').map(([path])=>path), ...makers.flatMap(m=>[`/makers/${m.makerHandle}`,`/makers/${m.makerHandle}/menu`]), ...prospects.map(p=>`/places/${encodeURIComponent(p.id)}`),
    ...items.map(i=>makerItemPath(i.supplier.makerHandle,i.slug)), ...stories.map(s=>`/makers/${s.supplier?.makerHandle}/stories/${s.slug}`),
    ...journal.map(j=>`/blog/${encodeURIComponent(j.slug)}`), ...editorialGuides.filter(g=>!managed.has(g.slug)).map(g => guidePath(g.slug))];
  paths.push('/food-resources','/food-prices/methodology');for(const {name,count} of await commodities().catch(()=>[])){const path=pricePath(name);if(path&&count>=2)paths.push(path)}
  if(await hasPublishedPrices().catch(()=>false))paths.push('/food-prices');
  if(content.some(c=>c.kind==="ingredient"))paths.push("/ingredients");
  const dates=new Map<string,Date>();
  const date=(path:string,value:Date|undefined)=>{if(value instanceof Date&&!Number.isNaN(value.getTime()))dates.set(path,value);};
  fieldNotes.forEach(n=>{if(n.reviewed)date(notePath(n),new Date(n.reviewed+'T00:00:00+05:30'))});
  content.forEach(c=>date(contentPath(c.kind,c.slug),c.updatedAt));makers.forEach(m=>date('/makers/'+m.makerHandle,m.updatedAt));items.forEach(i=>date(makerItemPath(i.supplier.makerHandle,i.slug),i.updatedAt));stories.forEach(s=>date('/makers/'+s.supplier?.makerHandle+'/stories/'+s.slug,s.updatedAt));journal.forEach(j=>date('/blog/'+encodeURIComponent(j.slug),j.updatedAt));prospects.forEach(p=>date('/places/'+encodeURIComponent(p.id),p.updatedAt));
  return [...new Set(paths)].filter(isPublicSitemapPath).map(path=>({url:absoluteUrl(path),...(dates.has(path)?{lastModified:dates.get(path)}:{})}));
}
