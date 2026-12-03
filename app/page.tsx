import {SeasonalHomepage} from '@/components/discovery/SeasonalDiscovery';
import {TrendingShelf} from '@/components/discovery/TrendingShelf';
import {FreshProductShelf,WeekendDropShelf,NewBusinessShelf} from '@/components/discovery/FreshShelves';
import HomeNewsletter from '@/components/newsletter/HomeNewsletter';
import NewsletterWelcome from '@/components/newsletter/NewsletterWelcome';
import {LiveShelf} from '@/components/discovery/LiveShelf';
import Image from 'next/image';
import DiscoveryHeroCarousel from '@/components/discovery/DiscoveryHeroCarousel';
import {getPageConfig} from '@/lib/sitePages';
import {GuideShelfFromCms} from '@/components/discovery/DiscoveryGuides';
import Link from 'next/link';
import {ArrowUpRight} from 'lucide-react';
import {HubPaths,AtlasShelf,ReturnShelf,CultureShelf} from '@/components/discovery/Hub';
import ExploreSearch from '@/components/discovery/ExploreSearch';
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
 const [config,venues,prospects,stories]=await Promise.all([
 getPageConfig('home'),
 prisma.supplier.findMany({where:{...publicMakerWhere,businessType:{in:[...diningBusinessTypes]}},take:4,orderBy:[{name:'asc'},{id:'asc'}],select:{id:true,name:true,makerHandle:true,makerTown:true,makerBio:true,businessType:true}}).catch(e=>{console.error('Homepage venues',e);return []}),
 prisma.discoveryProspect.findMany({where:{...directoryProspectWhere,category:{in:diningCategories}},select:publicProspectSelect,take:4,orderBy:[{reviewedAt:'desc'},{id:'asc'}]}).catch(e=>{console.error('Homepage profiles',e);return []}),
 prisma.blog.findMany({where:{published:true,isDeleted:false,supplier:publicMakerWhere},take:3,orderBy:[{publishedAt:'desc'},{id:'asc'}],select:{id:true,title:true,slug:true,excerpt:true,supplier:{select:{name:true,makerHandle:true}}}}).catch(e=>{console.error('Homepage articles',e);return []})
 ]);
 const pathsEnabled=config.sections.some(s=>s.id==='paths'&&s.enabled);
 const journalEnabled=config.sections.some(s=>s.id==='journal'&&s.enabled);
 return <div className="fp26-home fp-discovery-home"><NewsletterWelcome/><div className="fp26-shell">
 <div className="fp-home-hero"><section className="fp-explore-intro" aria-labelledby="home-headline"><p className="fp26-label">{config.eyebrow}</p><h1 id="home-headline">{config.title}</h1><p className="fp26-deck">{config.description}</p><div className="mt-3"><Link href="/countries" className="fp26-textlink">Country: Sri Lanka · Explore countries <ArrowUpRight size={14}/></Link></div><ExploreSearch/></section><DiscoveryHeroCarousel/></div>
 <nav aria-label="New food discoveries" className="flex flex-wrap items-center gap-3 py-4"><Link className="fp26-textlink" href="/food-guide">Food guide <ArrowUpRight size={15}/></Link><Link className="fp26-textlink" href="/food-map">Food map <ArrowUpRight size={15}/></Link><Link className="fp26-textlink" href="/food-feed">FreshPick feed <ArrowUpRight size={15}/></Link><Link className="fp26-textlink" href="/food-passport">Food passport <ArrowUpRight size={15}/></Link><Link className="fp26-textlink" href="/ask-freshpick">Ask FreshPick <ArrowUpRight size={15}/></Link><Link className="fp26-textlink" href="/price-explorer">Price explorer <ArrowUpRight size={15}/></Link><Link className="fp26-textlink" href="/fresh">Fresh this week <ArrowUpRight size={15}/></Link><Link className="fp26-textlink" href="/drops">Upcoming drops <ArrowUpRight size={15}/></Link><Link className="fp26-textlink" href="/food-products">All food products <ArrowUpRight size={15}/></Link><Link className="fp26-textlink" href="/following">Following <ArrowUpRight size={15}/></Link><Link className="fp26-textlink" href="/requests">Request food <ArrowUpRight size={15}/></Link><Link className="fp26-textlink" href="/trade">Trade <ArrowUpRight size={15}/></Link></nav>
 <section className="my-8 rounded-3xl bg-[#191c19] p-6 text-[#f5f8f0] sm:p-10" aria-labelledby="freshpick-discovery-title"><p className="text-xs font-semibold uppercase tracking-widest text-[#a9db76]">Get to know FreshPick</p><h2 id="freshpick-discovery-title" className="mt-3 font-heading text-3xl font-semibold sm:text-5xl">Discover food. Learn something new. Connect locally.</h2><p className="mt-4 max-w-3xl text-[#c7d3c2] leading-7">FreshPick is Sri Lanka’s independent food discovery platform. Find places to eat, food products and local brands, learn about food culture and growing your own food, and contact businesses directly. FreshPick does not take orders or deliver food.</p><div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{[{title:'Find food & local businesses',desc:'Explore restaurants, cafés, bakeries, makers and groceries.',href:'/discover'},{title:'Learn, grow & cook',desc:'Read practical food guides, home gardening tips and cooking ideas.',href:'/guides'},{title:'Explore food culture',desc:'Discover local dishes, festive traditions and upcoming food events.',href:'/traditions'},{title:'Find events & markets',desc:'Plan your next food outing with sourced event information.',href:'/experiences'},{title:'Connect with a business',desc:'Contact makers directly or request a quotation.',href:'/requests'},{title:'Grow your food business',desc:'Publish offerings, share stories and get discovered.',href:'/for-businesses'}].map(item=><Link key={item.href} href={item.href} className="rounded-2xl border border-white/15 bg-[#242a24] p-5 hover:border-[#a9db76] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"><h3 className="font-semibold text-[#f5f8f0]">{item.title}</h3><p className="mt-2 text-sm text-[#c7d3c2]">{item.desc}</p><span className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-[#a9db76]">Explore <ArrowUpRight size={15} aria-hidden="true"/></span></Link>)}</div><Link href="/how-it-works" className="mt-6 inline-flex min-h-12 items-center gap-2 rounded-full bg-[#a9db76] px-5 font-semibold text-[#202e28]">See how FreshPick works <ArrowUpRight size={16} aria-hidden="true"/></Link></section>
 <SeasonalHomepage/>
 {config.sections.filter(section=>section.enabled).map(section=>{const intro=section.intro?<p className="fp26-meta mb-4">{section.intro}</p>:null;switch(section.id){
 case 'trending': return <TrendingShelf key={section.id} title={section.title} intro={section.intro}/>;
 case 'freshProducts': return <FreshProductShelf key={section.id} title={section.title} intro={section.intro}/>;
 case 'weekendDrops': return <WeekendDropShelf key={section.id} title={section.title} intro={section.intro}/>;
 case 'newBusinesses': return <NewBusinessShelf key={section.id} title={section.title} intro={section.intro}/>;
 case 'live': return <div key={section.id} className="fp-home-panel" data-home-section={section.id}>{intro}<LiveShelf title={section.title}/></div>;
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
 case 'business': return <div key={section.id} className="fp-home-panel" data-home-section={section.id}>{intro}<section className="fp26-business-band fp-home-business"><div className="fp-home-business-copy"><p className="fp26-label">For restaurants &amp; food businesses</p><h2>{section.title}</h2><p>Introduce your food to people who are looking for something new. FreshPick gives independent food businesses a place to showcase their craft and connect directly with customers.</p><ul><li>Build your own public business profile.</li><li>Publish menus, products and original stories.</li><li>Keep customers informed about your latest offerings.</li></ul><div className="fp-business-actions"><Link className="fp26-action" href="/join">List your business <ArrowUpRight size={18}/></Link><Link className="fp26-textlink" href="/for-businesses">See how it works <ArrowUpRight size={16}/></Link></div><p className="fp-home-business-note">Free to apply. No checkout or delivery obligation.</p></div><figure className="fp-home-business-photo"><Image src="/images/editorial/restaurant-kitchen.webp" alt="Chefs preparing food in a restaurant kitchen" fill sizes="(max-width:760px) 100vw, 40vw"/></figure></section></div>;
 case 'guides': return <div key={section.id} className="fp-home-panel" data-home-section={section.id}>{intro}<GuideShelfFromCms title={section.title}/></div>;
 }})}
 </div></div>;
}
