import Link from 'next/link';
import {SeasonalProducts,SeasonalReferences,SeasonalTopics,SeasonalHero,SeasonalPlanning,SeasonalBusinessCTA,SeasonalJournal,SeasonalImageCredits} from '@/components/discovery/SeasonalDiscovery';
import {pageMetadata,breadcrumbJsonLd,serializeJsonLd} from '@/lib/seo';
import {absoluteUrl} from '@/lib/config/site';
import {seasonalTopics,seasonalPath} from '@/lib/seasonalDiscovery';
export const dynamic='force-dynamic';
const title='Christmas & New Year Food in Sri Lanka';
const description='Explore Christmas hampers, festive cakes, corporate food gifts and year-end catering in Sri Lanka. Find food businesses and official seasonal references.';
export const metadata=pageMetadata({title,description,path:seasonalPath()});
export default function SeasonalPage(){
 return <div className="fp26-shell fp-seasonal-page py-10"><script type="application/ld+json" dangerouslySetInnerHTML={{__html:serializeJsonLd(breadcrumbJsonLd([{name:'Home',path:'/'},{name:'Seasonal food',path:seasonalPath()}]))}}/><script type="application/ld+json" dangerouslySetInnerHTML={{__html:serializeJsonLd({'@context':'https://schema.org','@type':'CollectionPage',name:title,description,url:absoluteUrl(seasonalPath()),inLanguage:'en-LK',isPartOf:{'@id':absoluteUrl('/#website')},mainEntity:{'@type':'ItemList',itemListElement:seasonalTopics.map((t,i)=>({'@type':'ListItem',position:i+1,name:t.title,url:absoluteUrl(seasonalPath(t.slug))}))}})}}/><nav className="fp-seasonal-breadcrumb" aria-label="Breadcrumb"><Link href="/">Home</Link><span aria-hidden="true">/</span><span aria-current="page">Seasonal food</span></nav><SeasonalHero/><div className="my-5"><Link href="/seasonal/christmas-hampers#compare-hampers" className="fp-seasonal-cta">Compare Christmas Hampers</Link></div><SeasonalTopics/><SeasonalJournal/><SeasonalReferences/><SeasonalProducts/><SeasonalPlanning/><SeasonalBusinessCTA/><SeasonalImageCredits/><p className="fp-seasonal-disclosure"><Link href="/editorial-policy" className="fp-seasonal-quiet">Our editorial policy</Link></p></div>;
}
