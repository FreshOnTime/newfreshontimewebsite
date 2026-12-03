import Link from 'next/link';
import AreaSuggestions from '@/components/discovery/AreaSuggestions';
import {nationwideArea} from '@/lib/foodDepartments';
import {EditorialHeader} from '@/components/discovery/Editorial';
import {GuideCards} from '@/components/discovery/DiscoveryGuides';
import {matchGuides} from '@/lib/guideSearch';
import {readPublishedContent} from '@/lib/discoveryContent';
import {directoryMetadata} from '@/lib/seo';
import {getPageConfig} from '@/lib/sitePages';
export const dynamic='force-dynamic';
type Props={searchParams:Promise<{q?:string;kind?:string;area?:string}>};
const categories=['Comparison','Meal ideas','Place guide','Food guide','Home gardening','Home cooking','Recipe'];
export async function generateMetadata({searchParams}:Props){const c=await getPageConfig('guides');return directoryMetadata('/guides',c.seoTitle,c.seoDescription,await searchParams);}
export default async function Guides({searchParams}:Props){const params=await searchParams,q=typeof params.q==='string'?params.q.trim().slice(0,100):'',kind=categories.find(c=>c===params.kind)||'',area=nationwideArea(params.area);const [config,all]=await Promise.all([getPageConfig('guides'),readPublishedContent('guide')]);const entries=matchGuides(all,q,area,kind);return <div className="fp26-shell fp26-directory fp-charcoal-discovery"><EditorialHeader eyebrow={config.eyebrow} title={config.title} description={config.description}/><nav aria-label="Popular guide topics" className="mt-5 flex flex-wrap gap-3"><Link href="/guides?kind=Home%20gardening" className="fp26-action">Grow your own food</Link><Link href="/guides?kind=Home%20cooking" className="fp26-action">Cook at home</Link><Link href="/guides" className="fp26-textlink">All guides</Link></nav><form key={JSON.stringify([q,kind,area])} action="/guides" role="search" className="fp26-filters fp-brand-filters"><label><span>Search guides</span><div><input name="q" defaultValue={q} maxLength={100} placeholder="Home gardens, cooking, breakfast…"/></div></label><label><span>Town or area</span><div><input name="area" list="guide-area-options" autoComplete="off" defaultValue={area} maxLength={100} placeholder="All of Sri Lanka"/><AreaSuggestions id="guide-area-options"/></div></label><label className="fp-filter-select"><span id="guide-type-label">Guide type</span><select aria-labelledby="guide-type-label" name="kind" defaultValue={kind}><option value="">All guides</option>{categories.map(c=><option key={c}>{c}</option>)}</select></label><button className="fp26-action" type="submit">Search</button></form><section className="fp26-guide-section mt-6">{entries.length?<GuideCards entries={entries}/>:<div className="fp26-empty"><p>No matching published guides yet.</p><Link href="/guides">Browse all</Link></div>}</section></div>}
