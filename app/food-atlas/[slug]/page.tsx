import { dishPhoto } from '@/lib/pagePhotos';
import ArticlePhoto from '@/components/discovery/ArticlePhoto';
import {FoodTip} from '@/components/discovery/DiscoveryLinks';
import {cache} from 'react';
import Link from 'next/link';
import {editorialArticle,dishDefinitionGraph} from '@/lib/editorialSearch';
import {dishShortName} from '@/lib/dishPhotography';
import {notFound} from 'next/navigation';
import {getPublishedDishes as fetchDishes,relatedDishReading,contentPath} from '@/lib/discoveryContent';
import {dishPath} from '@/lib/foodAtlas';
import {pageMetadata,serializeJsonLd,breadcrumbJsonLd} from '@/lib/seo';
import {absoluteUrl} from '@/lib/config/site';
import {TriedButton} from '@/components/discovery/FoodPassport';
import {SavePick} from '@/components/makers/SavedPicks';
import {ShareDiscovery} from '@/components/discovery/ShareDiscovery';
import {DishCards} from '@/components/discovery/Hub';
import {SectionHeading} from '@/components/discovery/Editorial';
const getPublishedDishes = cache(fetchDishes);
type Props={params:Promise<{slug:string}>};
export const dynamic='force-dynamic';
export async function generateMetadata({params}:Props){const {slug}=await params;const dishes=await getPublishedDishes();const d=dishes.find(x=>x.slug===slug);return d?pageMetadata({path:dishPath(d),title:d.name+' — Sri Lankan Food Atlas',description:d.name+' — '+d.intro,type:'article',publishedAt:d.publishedAt,updatedAt:d.updatedAt}):{robots:{index:false}};}
export default async function DishPage({params}:Props){const {slug}=await params;const dishes=await getPublishedDishes();const d=dishes.find(x=>x.slug===slug);if(!d)notFound();const reading = await relatedDishReading(slug);
 const traditions = reading.filter(row => row.kind === 'tradition');
 const guides = reading.filter(row => row.kind === 'guide');
 const name = dishShortName(d.name);
 const question = /^(?:string )?hoppers$/i.test(name) ? 'What are '+name.toLowerCase()+'?' : 'What is '+name+'?';
 const aliases = [...new Set([d.name,...d.aliases])].filter(a=>a && a!==dishShortName(d.name)).slice(0,5);
 return <div className="fp26-shell fp-culture-page fp-dish-compact-page"><article><script type="application/ld+json" dangerouslySetInnerHTML={{__html:serializeJsonLd(breadcrumbJsonLd([{name:'Food Atlas',path:'/food-atlas'},{name:dishShortName(d.name),path:dishPath(d)}]))}}/><script type="application/ld+json" dangerouslySetInnerHTML={{__html:serializeJsonLd(dishDefinitionGraph(editorialArticle({path:dishPath(d),title:dishShortName(d.name),summary:d.intro,publishedAt:d.publishedAt,updatedAt:d.updatedAt,sourceUrl:d.source,aliases,category:d.category}),{path:dishPath(d),name,description:d.intro,aliases}))}}/><header className="fp26-article-title fp-dish-compact-header"><Link className="fp26-label" href="/food-atlas">Food Atlas / {d.category}</Link><h1>{dishShortName(d.name)}</h1><p className="fp26-meta"><Link href="/editorial-policy">FreshPick editorial</Link>{d.updatedAt&&<> · Updated <time dateTime={d.updatedAt.toISOString()}>{new Intl.DateTimeFormat("en-LK",{dateStyle:"medium",timeZone:"Asia/Colombo"}).format(d.updatedAt)}</time></>}</p><div className="fp26-byline"><SavePick href={dishPath(d)} title={dishShortName(d.name)} kind="Dish"/><TriedButton href={dishPath(d)} title={dishShortName(d.name)}/><ShareDiscovery title={dishShortName(d.name)} url={absoluteUrl(dishPath(d))}/></div></header><ArticlePhoto photo={dishPhoto(d.slug)}/><div className="fp26-reading fp-culture-reading fp-dish-compact-reading"><h2 id="about-dish">{question}</h2><p>{d.intro}</p><p>{d.detail}</p>{reading.some(x=>x.kind==='ingredient')&&<section><h2>Ingredients</h2>{reading.filter(x=>x.kind==='ingredient').map(x=><Link key={x.slug} className="mr-3 underline" href={contentPath(x.kind,x.slug)}>{x.title}</Link>)}</section>}<div className="fp-dish-fact-panel"><h2>Dish facts</h2><div className="overflow-x-auto"><table className="w-full text-left"><caption className="sr-only">Facts about {name}</caption><tbody><tr><th scope="row" className="p-2">Category</th><td className="p-2">{d.category}</td></tr>{aliases.length>0&&<tr><th scope="row" className="p-2">Also known as</th><td className="p-2">{aliases.join(" · ")}</td></tr>}<tr><th scope="row" className="p-2">Editorial reference</th><td className="p-2"><a href={d.source} target="_blank" rel="noopener noreferrer">{d.sourceName}</a></td></tr></tbody></table></div></div><h2>Things to try</h2><ol className="fp-culture-facts">{d.try.map((t,i)=><li key={t}><span>{String(i+1).padStart(2,"0")}</span>{t}</li>)}</ol>{guides.length>0 && <section aria-labelledby="related-guides">
  <h2 id="related-guides">Guides featuring {dishShortName(d.name)}</h2>
  {guides.slice(0,4).map(g=><div key={g.slug} className="mb-5">
    <h3><Link className="underline" href={contentPath(g.kind,g.slug)}>{g.title}</Link></h3>
    <p>{g.summary}</p>
  </div>)}
 </section>}
 <h2>Where to look</h2><p>Explore published dining listings and menus related to {name}.</p><Link className="fp26-action" href={'/eat-drink?q='+encodeURIComponent(d.search)}>Find related dining discoveries</Link>{traditions.length>0&&<><h2>Related traditions</h2><ul>{traditions.map(t=><li key={t.slug}><Link href={contentPath(t.kind,t.slug)}>{t.title}</Link></li>)}</ul></>}<div className="my-4 flex flex-wrap gap-x-5 items-center"><Link className="underline" href="/food-passport">View food trails</Link><FoodTip path={dishPath(d)}/></div><h2>Related market information</h2><p><Link href="/guides/food-prices-sri-lanka">Sri Lankan food prices and official market reports</Link> · <Link href="/guides">Food and buying guides</Link></p><h2>Read more</h2><p><a href={d.source} target="_blank" rel="noopener noreferrer">{d.sourceName}</a> · Reference for this editorial note.</p><footer className="fp26-meta mt-6 border-t border-border pt-4">Listings are discovery references, not rankings or confirmed availability. Ask the business about ingredients, allergens and preparation before ordering.</footer></div></article><section className="fp26-guide-section mt-8"><SectionHeading title="Explore more dishes" href="/food-atlas" label="All dishes"/><DishCards entries={dishes.filter(x=>x.slug!==slug).slice(0,6)}/></section></div>}
