import Link from 'next/link';
import {HamperComparison} from '@/components/discovery/HamperComparison';
import type {HamperSearchParams} from '@/lib/hamperComparison';
import {notFound} from 'next/navigation';
import {SeasonalProducts,SeasonalReferences,SeasonalTopics,SeasonalHero,SeasonalPlanning,SeasonalBusinessCTA,SeasonalJournal,SeasonalImageCredits} from '@/components/discovery/SeasonalDiscovery';
import {pageMetadata,privateMetadata,breadcrumbJsonLd,serializeJsonLd} from '@/lib/seo';
import {absoluteUrl} from '@/lib/config/site';
import {seasonalTopics,seasonalPath,seasonalUpdated} from '@/lib/seasonalDiscovery';
export const dynamic='force-dynamic';
type Props={params:Promise<{slug:string}>;searchParams?:Promise<HamperSearchParams>};
export async function generateMetadata({params}:Props){const {slug}=await params;const t=seasonalTopics.find(x=>x.slug===slug);return t?pageMetadata({title:t.seoTitle,description:t.description,path:seasonalPath(t.slug)}):privateMetadata;}
export default async function SeasonalTopicPage({params,searchParams}:Props){
 const {slug}=await params,t=seasonalTopics.find(x=>x.slug===slug);if(!t)notFound();
 const path=seasonalPath(t.slug);
 return <div className="fp26-shell fp-seasonal-page py-10"><script type="application/ld+json" dangerouslySetInnerHTML={{__html:serializeJsonLd(breadcrumbJsonLd([{name:'Home',path:'/'},{name:'Seasonal food',path:seasonalPath()},{name:t.title,path}]))}}/><script type="application/ld+json" dangerouslySetInnerHTML={{__html:serializeJsonLd({'@context':'https://schema.org','@type':'WebPage',name:t.title,description:t.description,url:absoluteUrl(path),dateModified:seasonalUpdated,inLanguage:'en-LK',isPartOf:{'@id':absoluteUrl('/#website')},publisher:{'@id':absoluteUrl('/#organization')}})}}/><nav className="fp-seasonal-breadcrumb" aria-label="Breadcrumb"><Link href="/">Home</Link><span aria-hidden="true">/</span><Link href={seasonalPath()}>Seasonal food</Link><span aria-hidden="true">/</span><span aria-current="page">{t.seoTitle}</span></nav><SeasonalHero topic={t}/>{t.slug==='christmas-hampers'&&<HamperComparison search={await searchParams??{}}/>}<section className="fp-seasonal-answer"><p className="fp-seasonal-eyebrow">FreshPick answers</p><h2>{t.question}</h2><p>{t.answer}</p><p className="fp-seasonal-disclosure">Guide updated 2 December 2026 · <Link href="/editorial-policy" className="fp-seasonal-quiet">Editorial policy</Link></p></section><SeasonalJournal topic={t}/><SeasonalReferences topic={t}/><SeasonalProducts topic={t}/><SeasonalPlanning topic={t}/><nav aria-label="Related food discovery" className="fp-seasonal-related">{t.related.map(r=><Link key={r.path} className="fp-seasonal-quiet" href={r.path}>{r.name}</Link>)}</nav><SeasonalTopics current={t.slug}/><SeasonalBusinessCTA/><SeasonalImageCredits/></div>;
}
