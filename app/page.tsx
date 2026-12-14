import DishPicker from '@/components/discovery/DishPicker';
import {publishedDishChoices} from '@/lib/discoveryContent';
import DiscoveryPreferences from '@/components/discovery/DiscoveryPreferences';
import TrailSpotlight from '@/components/discovery/TrailSpotlight';
import {weeklyLinks} from '@/components/discovery/WeeklyDiscovery';
import {TrendingShelf} from '@/components/discovery/TrendingShelf';
import {FreshProductShelf,WeekendDropShelf,NewBusinessShelf} from '@/components/discovery/FreshShelves';
import HomeNewsletter from '@/components/newsletter/HomeNewsletter';
import {LiveShelf} from '@/components/discovery/LiveShelf';
import HomeCover from '@/components/discovery/HomeCover';
import styles from '@/components/discovery/HomeCover.module.css';
import {getPageConfig} from '@/lib/sitePages';
import type {PageConfig} from '@/lib/sitePageConfig';
import {homeDiscoverySections} from '@/lib/homeDiscoverySections';
import {GuideShelfFromCms} from '@/components/discovery/DiscoveryGuides';
import Link from 'next/link';
import {ArrowUpRight} from 'lucide-react';
import {HubPaths,AtlasShelf,ReturnShelf,CultureShelf} from '@/components/discovery/Hub';
import StartHere,{QuickDiscoveryLinks} from '@/components/discovery/StartHere';

import {DiscoveryChapters,SectionHeading} from '@/components/discovery/Editorial';
import {EditorialPicks,OccasionShelf,GiftCollectionLink,ConnectShelf} from '@/components/discovery/Curated';
import {ProspectCard} from '@/components/discovery/Directory';
import {publicMakerWhere} from '@/lib/makers';
import {directoryProspectWhere,publicProspectSelect,diningCategories} from '@/lib/discovery';
import {diningBusinessTypes} from '@/lib/businessTypes';
import PremiumBusinessCard from '@/components/discovery/PremiumBusinessCard';
import prisma from '@/lib/prisma';
import {pageMetadata} from '@/lib/seo';
export const dynamic='force-dynamic';
export async function generateMetadata(){const config=await getPageConfig('home');return pageMetadata({path:'/',title:config.seoTitle,description:config.seoDescription});}
export default async function Home(){
 const [config,venues,prospects,stories,choices,brands]=await Promise.all([
 getPageConfig('home'),
 prisma.supplier.findMany({where:{...publicMakerWhere,businessType:{in:[...diningBusinessTypes]}},take:3,orderBy:[{name:'asc'},{id:'asc'}],select:{id:true,name:true,makerHandle:true,makerTown:true,makerBio:true,businessType:true,businessCover:true,businessLogo:true}}).catch(e=>{console.error('Homepage venues',e);return []}),
 prisma.discoveryProspect.findMany({where:{...directoryProspectWhere,category:{in:diningCategories}},select:publicProspectSelect,take:4,orderBy:[{reviewedAt:'desc'},{id:'asc'}]}).catch(e=>{console.error('Homepage profiles',e);return []}),
 prisma.blog.findMany({where:{published:true,isDeleted:false,supplier:publicMakerWhere},take:3,orderBy:[{publishedAt:'desc'},{id:'asc'}],select:{id:true,title:true,slug:true,excerpt:true,supplier:{select:{name:true,makerHandle:true}}}}).catch(e=>{console.error('Homepage articles',e);return []}),
 publishedDishChoices().catch(()=>[]),
 prisma.supplier.findMany({where:{...publicMakerWhere,businessType:{in:['food_brand','maker']}},take:3,orderBy:[{name:'asc'},{id:'asc'}],select:{id:true,name:true,makerHandle:true,makerTown:true,makerBio:true,businessType:true,businessCover:true,businessLogo:true}}).catch(e=>{console.error('Homepage independent brands',e);return []}),
 ]);
 const pathsEnabled=config.sections.some(s=>s.id==='paths'&&s.enabled);
 const diningEnabled=config.sections.some(s=>s.id==='dining'&&s.enabled);
 const {primary,secondary}=homeDiscoverySections(config.sections.filter(section=>section.enabled));
 const renderSection=(section:PageConfig['sections'][number])=>{const intro=section.intro?<p className="fp26-meta mb-4">{section.intro}</p>:null;switch(section.id){
 case 'trending': return <TrendingShelf key={section.id} title={section.title} intro={section.intro}/>;
 case 'freshProducts': return <FreshProductShelf key={section.id} title={section.title} intro={section.intro}/>;
 case 'weekendDrops': return <WeekendDropShelf key={section.id} title={section.title} intro={section.intro}/>;
 case 'newBusinesses': return <NewBusinessShelf key={section.id} title={section.title} intro={section.intro}/>;
 case 'live': return <LiveShelf key={section.id} title={section.title} intro={section.intro}/>;
 case 'paths': return <div key={section.id} className="fp-home-panel" data-home-section={section.id}>{intro}<HubPaths title={section.title}/></div>;
 case 'dining': return <div key={section.id} className="fp-home-panel" data-home-section={section.id}>{intro}{venues.length?<section className="fp26-guide-section"><SectionHeading title={section.title} href="/eat-drink" label="Explore all places"/><div className="fp26-resultgrid">{venues.map(v=><PremiumBusinessCard key={v.id} business={v}/>)}</div></section>:<EditorialPicks group="dining" limit={3} heading={section.title}/>}</div>;
 case 'profiles': if((diningEnabled||!venues.length)&&!prospects.length)return null; return <div key={section.id} className="fp-home-panel" data-home-section={section.id}>{intro}{(venues.length>0||prospects.length>0)&&<section className="fp26-guide-section"><SectionHeading title={section.title} href="/eat-drink" label="All dining profiles"/><div className="fp26-resultgrid">{!diningEnabled&&venues.map(v=><PremiumBusinessCard key={v.id} business={v}/>)}{prospects.map(p=><ProspectCard key={p.id} business={p}/>)}</div></section>}</div>;
 case 'atlas': return <div key={section.id} className="fp-home-panel" data-home-section={section.id}>{intro}<AtlasShelf title={section.title}/></div>;
 case 'culture': return <div key={section.id} className="fp-home-panel" data-home-section={section.id}>{intro}<CultureShelf title={section.title}/></div>;
 case 'connections': if(pathsEnabled)return null; return <div key={section.id} className="fp-home-panel" data-home-section={section.id}>{intro}<ConnectShelf title={section.title}/></div>;
 case 'occasions': return <div key={section.id} className="fp-home-panel" data-home-section={section.id}>{intro}<OccasionShelf title={section.title}/></div>;
 case 'brands': return <div key={section.id} className="fp-home-panel" data-home-section={section.id}>{intro}{brands.length?<section className="fp26-guide-section"><SectionHeading title={section.title} href="/makers" label="All food brands"/><div className="fp26-resultgrid">{brands.map(b=><PremiumBusinessCard key={b.id} business={b} shape="square"/>)}</div></section>:<EditorialPicks group="makers" limit={3} heading={section.title}/>}</div>;
 case 'journal': return <div key={section.id} className="fp-home-panel" data-home-section={section.id}>{intro}<DiscoveryChapters title={section.title}/></div>;
 case 'newsletter': return <HomeNewsletter key={section.id} title={section.title} intro={section.intro}/>;
 case 'saved': return <div key={section.id} className="fp-home-panel" data-home-section={section.id}>{intro}<ReturnShelf title={section.title}/></div>;
 case 'gifts': return <div key={section.id} className="fp-home-panel" data-home-section={section.id}>{intro}<GiftCollectionLink title={section.title}/></div>;
 case 'businessStories': if(!stories.length)return null; return <div key={section.id} className="fp-home-panel" data-home-section={section.id}>{intro}{stories.length>0&&<section className="fp26-guide-section"><SectionHeading title={section.title} href="/stories" label="Read the journal"/><div className="fp26-resultgrid">{stories.map(story=><article className="fp26-index" key={story.id}><p className="fp26-label">{story.supplier?.name}</p><h3><Link href={'/makers/'+story.supplier?.makerHandle+'/stories/'+story.slug}>{story.title}</Link></h3><p>{story.excerpt}</p></article>)}</div></section>}</div>;
 case 'business': return <section key={section.id} className={styles.business} data-home-section={section.id}>
    <div>{intro}<p className="fp26-label">FreshPick for Business</p><h2>{section.title}</h2><p>Showcase your food, tell your story and connect directly with customers.</p><ul className="fp-business-benefit-list"><li>Public business profile</li><li>Menus & products</li><li>Stories & enquiries</li><li>Business Studio</li></ul></div>
    <Link className="fp26-action" href="/join">List your business <ArrowUpRight size={16} aria-hidden="true"/></Link>
    <Link className="fp26-textlink" href="/for-businesses">How it works</Link>
 </section>;
 case 'guides': return <div key={section.id} className="fp-home-panel" data-home-section={section.id}>{intro}<GuideShelfFromCms title={section.title}/></div>;
 }};
 return <div className="fp26-home fp-discovery-home fp2-home"><div className="fp26-shell">
 <HomeCover pathsEnabled={pathsEnabled} title={config.title} eyebrow={config.eyebrow} description={config.description}>
   <QuickDiscoveryLinks/>
 </HomeCover>
 {primary.map(renderSection)}
 {secondary.filter(s=>s.id!=='business'&&s.id!=='newsletter').map(renderSection)}
 <TrailSpotlight/>
 {secondary.filter(s=>s.id==='business').map(renderSection)}
 {secondary.filter(s=>s.id==='newsletter').map(renderSection)}
 <div className={styles.tools}>
   <details>
     <summary>Personalise discovery</summary>
     <DiscoveryPreferences/>
     <DishPicker dishes={choices}/>
     <nav aria-label="Discovery options"><Link href="/discover">All filters <ArrowUpRight size={16} aria-hidden="true"/></Link></nav>
   </details>
 </div>
 <section className={styles.more} aria-labelledby="freshpick-discovery-title">
   <h2 id="freshpick-discovery-title" className="sr-only">More ways to discover</h2>
   <details>
     <summary>Explore all FreshPick experiences</summary>
     <StartHere/>
     <Link className="underline underline-offset-4" href="/food-guide">What to eat in Sri Lanka</Link>
     <nav aria-label="Weekly discoveries">
       {weeklyLinks.map(({href,title})=><Link href={href} key={href}>{title}</Link>)}
       <Link href="/seasonal">Seasonal collections</Link>
       <Link href="/seasonal/christmas-hampers#compare-hampers">Compare Christmas Hampers</Link>
       <Link href="/locations/colombo">Where to eat in Colombo</Link>
       <Link href="/countries">Explore countries</Link>
       <Link href="/how-it-works">How FreshPick works</Link>
       <Link href="/trade">Wholesale trade</Link>
     </nav>
   </details>
 </section>
 </div></div>;
}
