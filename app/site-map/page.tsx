import { EditorialHeader } from '@/components/discovery/Editorial';
import {breakfastTrailPath, breakfastTrailTitle} from '@/lib/breakfastTrail';
import Link from 'next/link';
import {seasonalPath,seasonalTopics} from '@/lib/seasonalDiscovery';
import { makerDestinations } from '@/lib/makerDestinations';
import {departmentLinks,locationGuides} from '@/lib/searchDiscovery';
import {townDepartments,townLinks} from '@/lib/townPages';
import {pageMetadata} from '@/lib/seo';
export const metadata=pageMetadata({path:'/site-map',title:'FreshPick site map',description:'Browse FreshPick’s food departments, location guides, food culture, journal and business discovery pages.'});
export const dynamic='force-dynamic';
export default async function SiteMap() {
  const towns=await townLinks();
  return <div className="fp-map fp26-shell pb-12"><EditorialHeader title="Site map."/><ul className="fp-map-links">{[[breakfastTrailPath,breakfastTrailTitle] as const,...makerDestinations.filter(([path])=>path!=='/refund'),['/editorial-policy','Editorial policy'] as const,[seasonalPath(),'Christmas & New Year food'] as const,...seasonalTopics.map(t=>[seasonalPath(t.slug),t.title] as const),...departmentLinks.map(d=>[d.path,d.name] as const),...locationGuides.map(d=>[d.path,'Food in '+d.name] as const),...towns.map(t=>[t.path,townDepartments[t.department].title+' in '+t.name] as const)].map(([href,name]) => <li key={href}><Link className="block py-3 font-medium" href={href}>{name}</Link></li>)}</ul></div>;
}
