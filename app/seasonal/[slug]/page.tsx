import Link from 'next/link';
import {notFound} from 'next/navigation';
import {SeasonalProducts,SeasonalReferences,SeasonalTopics} from '@/components/discovery/SeasonalDiscovery';
import {pageMetadata,privateMetadata,breadcrumbJsonLd,serializeJsonLd} from '@/lib/seo';
import {absoluteUrl} from '@/lib/config/site';
import {seasonalTopics,seasonalPath,seasonalUpdated} from '@/lib/seasonalDiscovery';
export const dynamic='force-dynamic';
type Props={params:Promise<{slug:string}>};
export async function generateMetadata({params}:Props){const {slug}=await params;const t=seasonalTopics.find(x=>x.slug===slug);return t?pageMetadata({title:t.seoTitle,description:t.description,path:seasonalPath(t.slug)}):privateMetadata;}
export default async function SeasonalTopicPage({params}:Props){
 const {slug}=await params,t=seasonalTopics.find(x=>x.slug===slug);if(!t)notFound();
 const path=seasonalPath(t.slug);
 return <div className="fp26-shell fp-seasonal-page py-10"><script type="application/ld+json" dangerouslySetInnerHTML={{__html:serializeJsonLd(breadcrumbJsonLd([{name:'Home',path:'/'},{name:'Seasonal food',path:seasonalPath()},{name:t.title,path}]))}}/><script type="application/ld+json" dangerouslySetInnerHTML={{__html:serializeJsonLd({'@context':'https://schema.org','@type':'WebPage',name:t.title,description:t.description,url:absoluteUrl(path),dateModified:seasonalUpdated,inLanguage:'en-LK',isPartOf:{'@id':absoluteUrl('/#website')},publisher:{'@id':absoluteUrl('/#organization')}})}}/><nav aria-label="Breadcrumb"><Link href="/">Home</Link> / <Link href={seasonalPath()}>Seasonal food</Link></nav><header className="fp-seasonal-banner"><p className="fp-seasonal-kicker">Seasonal discovery · Sri Lanka</p><h1>{t.title}</h1><p>{t.intro}</p></header><section className="fp-seasonal-answer"><h2>{t.question}</h2><p>{t.answer}</p><p className="text-xs">Guide updated 2 December 2026 · <Link href="/editorial-policy" className="underline">Editorial policy</Link></p></section><SeasonalReferences topic={t}/><SeasonalProducts topic={t}/><section className="space-y-3"><h2 className="font-serif text-2xl">What to check before placing an order</h2><ul className="list-disc pl-6 space-y-2">{t.checks.map(check=><li key={check}>{check}</li>)}</ul><p>FreshPick does not process orders or guarantee availability. Arrange purchases directly with the business.</p></section><nav aria-label="Related food discovery" className="flex flex-wrap gap-4">{t.related.map(r=><Link key={r.path} className="fp26-textlink" href={r.path}>{r.name}</Link>)}</nav><section className="space-y-3"><h2 className="font-serif text-2xl">More seasonal food guides</h2><SeasonalTopics current={t.slug}/></section><Link href="/join" className="fp26-textlink">List your food business on FreshPick</Link></div>;
}
