import DishPicker from '@/components/discovery/DishPicker';
import {contentPath,formatEventDate,publishedContentWhere,publicContentSelect,publishedDishChoices} from '@/lib/discoveryContent';
import DiscoveryPreferences from '@/components/discovery/DiscoveryPreferences';
import {weeklyLinks} from '@/components/discovery/WeeklyDiscovery';
import {TrendingShelf} from '@/components/discovery/TrendingShelf';
import {FreshProductShelf,WeekendDropShelf,NewBusinessShelf} from '@/components/discovery/FreshShelves';
import HomeNewsletter from '@/components/newsletter/HomeNewsletter';
import {MakerPhoto} from '@/components/makers/MakerPhoto';
import {LiveShelf} from '@/components/discovery/LiveShelf';
import HomeCover from '@/components/discovery/HomeCover';
import styles from '@/components/discovery/HomeCover.module.css';
import {getPageConfig} from '@/lib/sitePages';
import {GuideShelfFromCms} from '@/components/discovery/DiscoveryGuides';
import Link from 'next/link';
import {ArrowUpRight,CalendarDays,ShoppingBag} from 'lucide-react';
import {HubPaths,AtlasShelf,ReturnShelf,CultureShelf} from '@/components/discovery/Hub';
import StartHere,{QuickDiscoveryLinks} from '@/components/discovery/StartHere';

import {DiscoveryChapters,SectionHeading} from '@/components/discovery/Editorial';
import {EditorialPicks,OccasionShelf,GiftCollectionLink,ConnectShelf} from '@/components/discovery/Curated';
import {ProspectCard} from '@/components/discovery/Directory';
import {publicMakerWhere} from '@/lib/makers';
import {directoryProspectWhere,publicProspectSelect,diningCategories} from '@/lib/discovery';
import {diningBusinessTypes,businessTypeLabel} from '@/lib/businessTypes';
import prisma from '@/lib/prisma';
import {pageMetadata} from '@/lib/seo';
export const dynamic='force-dynamic';
export async function generateMetadata(){const config=await getPageConfig('home');return pageMetadata({path:'/',title:config.seoTitle,description:config.seoDescription});}
export default async function Home(){
 const [rawConfig,venues,prospects,stories,choices,providers,events]=await Promise.all([
 getPageConfig('home'),
 prisma.supplier.findMany({where:{...publicMakerWhere,businessType:{in:[...diningBusinessTypes]}},take:4,orderBy:[{name:'asc'},{id:'asc'}],select:{id:true,name:true,makerHandle:true,makerTown:true,makerBio:true,businessType:true}}).catch(e=>{console.error('Homepage venues',e);return []}),
 prisma.discoveryProspect.findMany({where:{...directoryProspectWhere,category:{in:diningCategories}},select:publicProspectSelect,take:4,orderBy:[{reviewedAt:'desc'},{id:'asc'}]}).catch(e=>{console.error('Homepage profiles',e);return []}),
 prisma.blog.findMany({where:{published:true,isDeleted:false,supplier:publicMakerWhere},take:3,orderBy:[{publishedAt:'desc'},{id:'asc'}],select:{id:true,title:true,slug:true,excerpt:true,supplier:{select:{name:true,makerHandle:true}}}}).catch(e=>{console.error('Homepage articles',e);return []}),
 publishedDishChoices().catch(()=>[]),
 prisma.supplier.findMany({where:publicMakerWhere,take:6,orderBy:[{makerHomepageFeatured:'desc'},{createdAt:'desc'},{id:'asc'}],select:{id:true,name:true,makerHandle:true,makerTown:true,makerBio:true,businessType:true,businessCover:true,businessLogo:true,makerItems:{where:{published:true,moderationBlocked:false,image:{not:null}},orderBy:[{name:'asc'},{id:'asc'}],take:1,select:{image:true}}}}).catch(e=>{console.error('Homepage local businesses',e);return []}),
 prisma.discoveryContent.findMany({where:{...publishedContentWhere,kind:'event',endsAt:{gt:new Date()},startsAt:{not:null}},select:publicContentSelect,orderBy:[{startsAt:'asc'},{slug:'asc'}],take:3}).catch(()=>[]),
 ]);
 // Preserve current legacy-copy fallback while passing the effective CMS content to the hero.
 const config={...rawConfig,
 title:['Good things are closer than you think.','Discover something worth experiencing.'].includes(rawConfig.title)?'Good food. Great finds. Local experiences.':rawConfig.title,
 description:rawConfig.description==='Discover independent brands, local products, places to eat and the people behind them.'?'Explore fresh food, independent brands, local markets and experiences across Sri Lanka.':rawConfig.description};
 const pathsEnabled=config.sections.some(s=>s.id==='paths'&&s.enabled);
 const journalEnabled=config.sections.some(s=>s.id==='journal'&&s.enabled);
 const priority=['freshProducts','newBusinesses','weekendDrops','trending','live','profiles','dining','businessStories','journal','newsletter','business'];
 const homeSections=config.sections.filter(section=>section.enabled).filter(section=>priority.includes(section.id)).sort((a,b)=>priority.indexOf(a.id)-priority.indexOf(b.id));
 return <div className="fp26-home fp-discovery-home fp2-home"><div className="fp26-shell">
 <HomeCover pathsEnabled={pathsEnabled} title={config.title} eyebrow={config.eyebrow} description={config.description}>
   <QuickDiscoveryLinks/>
 </HomeCover>
 <div className={styles.tools}>
   <details>
     <summary>Personalise discovery</summary>
     <DiscoveryPreferences/>
   </details>
   <DishPicker dishes={choices}/>
   <nav aria-label="Discovery options">
     <Link href="/for-businesses">List your business <ArrowUpRight size={16} aria-hidden="true"/></Link>
     <Link href="/discover">All filters <ArrowUpRight size={16} aria-hidden="true"/></Link>
   </nav>
 </div>
 {homeSections.filter(section=>section.id==='freshProducts'||section.id==='newBusinesses').map(section=>section.id==='freshProducts'?<FreshProductShelf key={section.id} title={section.title} intro={section.intro}/>:<NewBusinessShelf key={section.id} title={section.title==='New on FreshPick'?'New to FreshPick':section.title} intro={section.intro}/>)}
 {providers.length>0&&<section className="fp-home-panel fp26-guide-section" data-home-section="independent-providers"><SectionHeading title="Explore businesses" href="/makers" label="Explore all businesses"/><p className="fp26-meta mb-4">Discover local brands, products and the people behind them.</p>{providers.length>0?<div className="fp26-resultgrid">{providers.map(v=><article className="fp26-index fp-premium-business-card" key={v.id}><div className="mb-3"><MakerPhoto image={v.businessCover||v.businessLogo||v.makerItems[0]?.image||null} name={v.name}/></div><p className="fp26-label">{businessTypeLabel(v.businessType)}{v.makerTown?' / '+v.makerTown:''}</p><h3>{v.name}</h3>{v.makerBio&&<p className="line-clamp-3">{v.makerBio}</p>}<Link className="fp26-textlink" href={'/makers/'+v.makerHandle}>View business portfolio <ArrowUpRight size={16}/></Link></article>)}</div>:<p>More independent makers will appear here as their listings are published. <Link className="fp26-textlink" href="/join">List your business</Link></p>}</section>}
 <section className="fp-home-panel fp26-guide-section" data-home-section="lifestyle-products-events"><SectionHeading title="More to discover" href="/discover" label="Explore all"/><div className="grid gap-3 sm:grid-cols-2"><Link href="/food-products" className="flex min-h-24 items-center gap-4 border border-border bg-white p-5 hover:bg-[#f5f5f5]"><ShoppingBag size={25} aria-hidden="true"/><span className="flex-1 font-semibold">Discover products</span><ArrowUpRight size={18} aria-hidden="true"/></Link><Link href="/experiences" className="flex min-h-24 items-center gap-4 border border-border bg-white p-5 hover:bg-[#f5f5f5]"><CalendarDays size={25} aria-hidden="true"/><span className="flex-1 font-semibold">Food &amp; events</span><ArrowUpRight size={18} aria-hidden="true"/></Link></div>{events.length>0&&<div className="mt-5 grid gap-3 md:grid-cols-3">{events.map(event=><Link key={event.slug} href={contentPath(event.kind,event.slug)} className="block border border-border bg-white p-5 hover:underline"><p className="text-xs font-semibold text-muted-foreground">{event.startsAt?formatEventDate(event.startsAt):''} · {event.location}</p><h3 className="mt-2 text-xl">{event.title}</h3><p className="mt-2 text-sm text-muted-foreground line-clamp-2">{event.summary}</p></Link>)}</div>}</section>
 {homeSections.filter(section=>section.id!=='freshProducts'&&section.id!=='newBusinesses').map(section=>{const intro=section.intro?<p className="fp26-meta mb-4">{section.intro}</p>:null;switch(section.id){
 case 'trending': return <TrendingShelf key={section.id} title={section.title} intro={section.intro}/>;
 case 'freshProducts': return <FreshProductShelf key={section.id} title={section.title} intro={section.intro}/>;
 case 'weekendDrops': return <WeekendDropShelf key={section.id} title={section.title} intro={section.intro}/>;
 case 'newBusinesses': return <NewBusinessShelf key={section.id} title={section.title==='New on FreshPick'?'New to FreshPick':section.title} intro={section.intro}/>;
 case 'live': return <LiveShelf key={section.id} title={section.title} intro={section.intro}/>;
 case 'paths': return <div key={section.id} className="fp-home-panel" data-home-section={section.id}>{intro}<HubPaths title={section.title}/></div>;
 case 'dining': return <div key={section.id} className="fp-home-panel" data-home-section={section.id}>{intro}<EditorialPicks group="dining" feature={!journalEnabled} heading={section.title}/></div>;
 case 'profiles': if(!venues.length&&!prospects.length)return null; return <div key={section.id} className="fp-home-panel" data-home-section={section.id}>{intro}{(venues.length>0||prospects.length>0)&&<section className="fp26-guide-section"><SectionHeading title={section.title} href="/eat-drink" label="All dining profiles"/><div className="fp26-resultgrid">{venues.map(v=><article className="fp26-index" key={v.id}><p className="fp26-label">{businessTypeLabel(v.businessType)}{v.makerTown?' / '+v.makerTown:''}</p><h3><Link href={'/makers/'+v.makerHandle}>{v.name}<ArrowUpRight size={18}/></Link></h3>{v.makerBio&&<p className="line-clamp-3">{v.makerBio}</p>}</article>)}{prospects.map(p=><ProspectCard key={p.id} business={p}/>)}</div></section>}</div>;
 case 'atlas': return <div key={section.id} className="fp-home-panel" data-home-section={section.id}>{intro}<AtlasShelf title={section.title}/></div>;
 case 'culture': return <div key={section.id} className="fp-home-panel" data-home-section={section.id}>{intro}<CultureShelf title={section.title}/></div>;
 case 'connections': if(pathsEnabled)return null; return <div key={section.id} className="fp-home-panel" data-home-section={section.id}>{intro}<ConnectShelf title={section.title}/></div>;
 case 'occasions': return <div key={section.id} className="fp-home-panel" data-home-section={section.id}>{intro}<OccasionShelf title={section.title}/></div>;
 case 'brands': return <div key={section.id} className="fp-home-panel" data-home-section={section.id}>{intro}<EditorialPicks group="makers" limit={3} heading={section.title}/></div>;
 case 'journal': return <div key={section.id} className="fp-home-panel" data-home-section={section.id}>{intro}<DiscoveryChapters title={section.title}/></div>;
 case 'newsletter': return <HomeNewsletter key={section.id} title={section.title} intro={section.intro}/>;
 case 'saved': return <div key={section.id} className="fp-home-panel" data-home-section={section.id}>{intro}<ReturnShelf title={section.title}/></div>;
 case 'gifts': return <div key={section.id} className="fp-home-panel" data-home-section={section.id}>{intro}<GiftCollectionLink title={section.title}/></div>;
 case 'businessStories': if(!stories.length)return null; return <div key={section.id} className="fp-home-panel" data-home-section={section.id}>{intro}{stories.length>0&&<section className="fp26-guide-section"><SectionHeading title={section.title} href="/stories" label="Read the journal"/><div className="fp26-resultgrid">{stories.map(story=><article className="fp26-index" key={story.id}><p className="fp26-label">{story.supplier?.name}</p><h3><Link href={'/makers/'+story.supplier?.makerHandle+'/stories/'+story.slug}>{story.title}</Link></h3><p>{story.excerpt}</p></article>)}</div></section>}</div>;
 case 'business': return <section key={section.id} className={styles.business} data-home-section={section.id}>
    <div>{intro}<h2>{section.title}</h2><p>Publish your menu or products and let customers contact you directly.</p></div>
    <Link className="fp26-action" href="/join">List your business <ArrowUpRight size={16} aria-hidden="true"/></Link>
    <Link className="fp26-textlink" href="/for-businesses">How it works</Link>
 </section>;
 case 'guides': return <div key={section.id} className="fp-home-panel" data-home-section={section.id}>{intro}<GuideShelfFromCms title={section.title}/></div>;
 }})}
 <section className={styles.more} aria-labelledby="freshpick-discovery-title">
   <h2 id="freshpick-discovery-title">What is FreshPick?</h2>
   <p>FreshPick is Sri Lanka’s independent lifestyle discovery platform. Contact businesses directly for orders and availability.</p>
   <Link className="underline underline-offset-4" href="/discover">Explore all discoveries</Link>
   <details>
     <summary>Explore all FreshPick experiences</summary>
     <StartHere/>
     <nav aria-label="Weekly discoveries">
       {weeklyLinks.filter(({href})=>!href.startsWith('/food-passport')&&!href.startsWith('/food-map')).map(({href,title})=><Link href={href} key={href}>{title}</Link>)}
       <Link href="/discover?scope=providers">Independent makers &amp; local providers</Link>
       <Link href="/seasonal">Seasonal collections</Link>
       <Link href="/locations/colombo">Where to eat in Colombo</Link>
       <Link href="/countries">Explore countries</Link>
       <Link href="/how-it-works">How FreshPick works</Link>
       <Link href="/trade">Wholesale trade</Link>
     </nav>
   </details>
 </section>
 </div></div>;
}
