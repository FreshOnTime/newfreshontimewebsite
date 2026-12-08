import {WeeklyBusinessCard,WeeklyDiscoveryLinks} from '@/components/discovery/WeeklyDiscovery';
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
import StartHere,{QuickDiscoveryLinks} from '@/components/discovery/StartHere';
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
 <div className="fp-home-hero"><section className="fp-explore-intro" aria-labelledby="home-headline"><p className="fp26-label">{config.eyebrow}</p><h1 id="home-headline">{config.title}</h1><p className="fp26-deck">{config.description}</p><div className="mt-3"><Link href="/countries" className="fp26-textlink">Country: Sri Lanka · Explore countries <ArrowUpRight size={14}/></Link></div><ExploreSearch/>
 <nav aria-label="Choose your FreshPick journey" className="mt-5 flex flex-wrap items-center gap-3">
  <Link href="/discover" className="fp26-action inline-flex min-h-11 items-center gap-2">Explore food <ArrowUpRight size={18} aria-hidden="true"/></Link>
  <Link href="/join" className="inline-flex min-h-11 items-center gap-2 rounded-md border border-[#56714e] px-4 py-2 font-semibold text-[#243d24] hover:bg-[#edf2e8] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2">List your business <ArrowUpRight size={16} aria-hidden="true"/></Link>
 </nav>
 <p className="mt-2 text-sm leading-6 text-muted-foreground">Explore without an account. Food businesses can apply for free.</p>
 <QuickDiscoveryLinks/></section><DiscoveryHeroCarousel/></div>
 <section className="my-8 border-y border-border py-6 sm:py-8" aria-labelledby="home-personal-discovery">
 <div className="grid gap-5 lg:grid-cols-[1fr_1.5fr] lg:items-end">
  <div><p className="fp26-label">Find your next favourite</p><h2 id="home-personal-discovery" className="mt-2 font-heading text-2xl sm:text-3xl">Make discovery yours.</h2><p className="mt-2 max-w-lg text-sm leading-6 text-muted-foreground">Choose what you want to find and where. No account needed.</p></div>
  <form action="/discover" className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
   <label className="grid gap-1 text-sm font-medium">I'm looking for<select name="scope" className="min-h-12 min-w-0 rounded-md border border-border bg-background px-3 text-base"><option value="">Everything</option><option value="dining">Restaurants & cafés</option><option value="makers">Food businesses</option><option value="products">Food products</option><option value="gifting">Food gifts</option><option value="guides">Food guides</option><option value="live">Live vendors</option></select></label>
   <label className="grid gap-1 text-sm font-medium">Town or area<input name="area" maxLength={100} placeholder="Anywhere in Sri Lanka" className="min-h-12 min-w-0 rounded-md border border-border bg-background px-3 text-base"/></label>
   <button type="submit" className="fp26-action min-h-12 justify-center">Find food <ArrowUpRight size={16} aria-hidden="true"/></button>
  </form>
 </div>
 <p className="mt-4 text-sm text-muted-foreground">Already found something you love? <Link href="/saved" className="font-semibold underline underline-offset-4">Open your saved picks</Link> or <Link href="/food-passport" className="font-semibold underline underline-offset-4">explore your Food Passport</Link>.</p>
 </section>
 <section className="my-8 rounded-3xl bg-[#191c19] p-5 text-[#f5f8f0] sm:p-8" aria-labelledby="freshpick-discovery-title"><p className="text-xs font-semibold uppercase tracking-widest text-[#a9db76]">Start here · Explore your way</p><h2 id="freshpick-discovery-title" className="mt-2 font-heading text-3xl font-semibold sm:text-4xl">What is FreshPick?</h2><p className="mt-3 max-w-3xl text-[#c7d3c2] leading-7">FreshPick is Sri Lanka’s independent food discovery platform. Find where to eat, learn what to try, discover local makers and contact businesses directly. FreshPick does not take orders or deliver food.</p><details className="mt-5 border-t border-white/15 pt-4"><summary className="cursor-pointer py-2 font-semibold text-[#a9db76] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2">Explore all FreshPick experiences</summary><StartHere/></details><div className="mt-5 flex flex-wrap items-center gap-4 border-t border-white/15 pt-4"><Link href="/how-it-works" className="inline-flex min-h-11 items-center gap-2 text-[#a9db76] font-semibold underline">See how FreshPick works <ArrowUpRight size={16} aria-hidden="true"/></Link><Link href="/for-businesses" className="inline-flex min-h-11 items-center gap-2 text-[#a9db76] font-semibold underline">Grow your food business <ArrowUpRight size={16} aria-hidden="true"/></Link><Link href="/trade" className="inline-flex min-h-11 items-center gap-2 text-[#a9db76] font-semibold underline">Wholesale trade <ArrowUpRight size={16} aria-hidden="true"/></Link></div></section>
 <section aria-labelledby="home-seasonal-picks" className="my-6 border-y border-border py-5">
 <h2 id="home-seasonal-picks" className="fp26-label">Editor’s picks</h2>
 <div className="mt-3 flex flex-wrap gap-x-6 gap-y-2">
  <Link href="/seasonal/christmas-hampers#compare-hampers" className="inline-flex min-h-11 items-center gap-2 font-semibold underline underline-offset-4">Compare Christmas Hampers <ArrowUpRight size={16} aria-hidden="true"/></Link>
  <Link href="/food-map/colombo-breakfast-trail" className="inline-flex min-h-11 items-center gap-2 font-semibold underline underline-offset-4">Try the Colombo Breakfast Trail <ArrowUpRight size={16} aria-hidden="true"/></Link>
 </div>
 </section>
 <SeasonalHomepage/>
 <WeeklyDiscoveryLinks/>
 <WeeklyBusinessCard/>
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
