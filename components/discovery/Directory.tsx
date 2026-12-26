import MapCredit from '@/components/discovery/MapCredit';
import SponsoredBusinesses from './SponsoredBusinesses';
import {shouldListOfferings} from '@/lib/directoryOfferings';
import FoodMap from './FoodMap';
import {validPublicCoordinates} from '@/lib/publicMapLocation';
import {dishTerm} from '@/lib/foodDiscovery';
import Link from 'next/link';
import {BusinessCard} from './BusinessCard';
import {collectionJsonLd} from '@/lib/searchDiscovery';
import {serializeJsonLd} from '@/lib/seo';
import AreaSuggestions from './AreaSuggestions';
import TrackView from '@/components/analytics/TrackView';
import DirectoryFilters from './DirectoryFilters';
import {directorySort,directorySortLabels,directorySorts,resultSummary} from '@/lib/directorySort';
import {nationwideArea,type FoodDepartment} from '@/lib/foodDepartments';
import {DepartmentNav} from './DepartmentMenu';
import type { Prisma } from '@prisma/client';
import {foodSpecialties,specialtyLabels,specialtyLabel,giftSpecialties,matchSpecialties} from '@/lib/businessSpecialties';
import {ArrowUpRight,Search,MapPin,ArrowLeft,ArrowRight} from 'lucide-react';
import {EditorialHeader,GuideShelf,SectionHeading} from './Editorial';
import {listProspects,searchText,pageNumber,publicLink,type DiscoveryMode,type PublicProspect} from '@/lib/discovery';
import {withoutFilter} from '@/lib/listingFeedback';
import {selectableBusinessTypes as businessTypes,businessTypeLabels,businessTypeLabel,diningBusinessTypes,venueOnlyTypes,isVenueOnly,type BusinessType} from '@/lib/businessTypes';
import {publicItemSelect} from '@/lib/makerQueries';
import {MakerItemCard} from '@/components/makers/MakerCards';
import {fieldNotes,notePath} from '@/lib/fieldNotes';
import prisma from '@/lib/prisma';
import {publicMakerWhere,foodKinds as makerKinds,makerItemPath} from '@/lib/makers';
import {EditorialPicks,OccasionShelf} from './Curated';
import {TrackedContact} from './DiscoveryTracking';
import {DishCards} from './Hub';
import {matchGuides} from '@/lib/guideSearch';
import {GuideCards} from './DiscoveryGuides';
import {getPublishedDishes,readPublishedContent} from '@/lib/discoveryContent';
import {matchDishes} from '@/lib/foodAtlas';
import {editorialMatches} from '@/lib/editorialDiscoveries';
import {editorialListings} from '@/lib/editorialVisibility';
import {dietaryTags,dietaryLabels} from '@/lib/productIntake';
import {positiveFilter,searchTerms,containsTerm} from '@/lib/discoveryMatching';
export function SocialLinks({business,track=false}:{business:Pick<PublicProspect,'id'|'website'|'instagram'|'facebook'|'tiktok'>;track?:boolean}){const links=[['Website',publicLink(business.website)],['Instagram',publicLink(business.instagram,'instagram.com')],['Facebook',publicLink(business.facebook,'facebook.com')],['TikTok',publicLink(business.tiktok,'tiktok.com')]] as const;return <div className="fp26-socials">{links.map(([label,url])=>url&&<TrackedContact key={label} prospectId={track?business.id:undefined} href={url} target="_blank" rel="noopener noreferrer">{label}<ArrowUpRight size={16} aria-hidden="true"/></TrackedContact>)}</div>}
export function ProspectCard({business,labels}:{business:PublicProspect;labels?:string[]}){return <article className="fp26-index"><p className="fp26-label">{business.category}</p><h3><Link href={'/places/'+encodeURIComponent(business.id)}>{business.name}<ArrowUpRight size={18} aria-hidden="true"/></Link></h3><p className="fp26-meta">Independent listing</p><MapCredit id={business.id}/>{business.area&&<p className="fp26-location"><MapPin size={14} aria-hidden="true"/>{business.area}</p>}{business.products&&<p className="line-clamp-3">{business.products}</p>}{!!labels?.length&&<p className="fp26-meta">{labels.join(' · ')}</p>}</article>}
export type DirectoryParams={q?:string|string[];area?:string|string[];town?:string|string[];page?:string|string[];kind?:string;type?:string;specialty?:string;scope?:string;maxPrice?:string;dietary?:string;sort?:string};
const config={all:{search:'Search by name or keyword',placeholder:'Restaurants, coffee, stories…',guide:['a-table-for-two','the-bread-window'],list:'Independent business profiles'},makers:{search:'Business or speciality',placeholder:'Chocolate, tea, coffee…',guide:['the-bread-window','the-price-on-the-jar','a-gift-worth-opening'],list:'Independent food businesses'},dining:{search:'Place or cuisine',placeholder:'Café, restaurant, catering…',guide:['a-table-for-two'],list:'Independent dining profiles'},products:{search:'Product or producer',placeholder:'Coffee, tea, chocolate…',guide:['the-price-on-the-jar'],list:'Producers'},gifting:{search:'Gift or supplier',placeholder:'Hamper, cake, chocolate…',guide:['a-gift-worth-opening'],list:'Potential gift suppliers'}};
export async function DiscoveryDirectory({mode,params,path,title,description,eyebrow,photo,department}:{mode:DiscoveryMode;params:DirectoryParams;path:string;title:string;description:string;eyebrow:string;photo?:string;department?:FoodDepartment}){
 const q=searchText(params.q),area=nationwideArea(params.area??params.town),page=pageNumber(params.page),settings=config[mode];
 const maxPrice=mode==='all' && (params.scope==='providers'||params.scope==='articles') ? undefined : positiveFilter(params.maxPrice);
 const sort=directorySort(params.sort);
 const dietary=mode==='all'?undefined:dietaryTags.find(tag=>tag===params.dietary);
 const articlesOnly=!department&&mode==='all'&&params.scope==='articles';
 const kind=makerKinds.find(k=>k===(department?department.kind:params.kind));
 const providersOnly=!department&&mode==='all'&&params.scope==='providers';
 const eligibleTypes:BusinessType[]|undefined=providersOnly?['maker','mobile_food']:mode==='dining'?[...diningBusinessTypes]:mode==='makers'?businessTypes.filter(t=>!venueOnlyTypes.some(v=>v===t)):undefined;
 const type=businessTypes.find(t=>t===(department?department.type:params.type)&&(!eligibleTypes||eligibleTypes.includes(t)));
 const businessSpecialties=mode==='gifting'?[...foodSpecialties,...giftSpecialties]:foodSpecialties;
 const specialty=businessSpecialties.find(s=>s===params.specialty);
 const matchedSpecialties=matchSpecialties(q);
 const translated=dishTerm(q);
 const terms=searchTerms(translated);
 const original=translated!==q?[containsTerm(q)]:[];
 const match={contains:q,mode:'insensitive' as const};
 const supplier={...publicMakerWhere,businessType:{in:mode==='gifting'?[...businessTypes,'gift_creator']:businessTypes},...(area?{makerTown:{contains:area,mode:'insensitive' as const}}:{})};
 const giftItem:Prisma.MakerItemWhereInput={OR:[{kind:'Food gifts'},{name:{contains:'gift',mode:'insensitive'}},{name:{contains:'hamper',mode:'insensitive'}}]};
 const classification:Prisma.SupplierWhereInput[]=[...(providersOnly?[{businessType:{in:['maker','mobile_food']}}]:[]),...(type?[{businessType:type}]:[]),...(specialty?[{businessSpecialties:{has:specialty}}]:[])];
 const businessWhere:Prisma.SupplierWhereInput={...supplier,AND:[...classification,...(eligibleTypes?[{businessType:{in:eligibleTypes}}]:[]),...(mode==='gifting'?[{OR:[{businessType:'gift_creator'},{businessSpecialties:{hasSome:giftSpecialties}},{makerItems:{some:{published:true,moderationBlocked:false,...giftItem}}}]}]:[]),...(kind?[{makerItems:{some:{kind,published:true,moderationBlocked:false}}}]:[]),...(q?[{OR:[{name:match},{makerBio:match},{makerItems:{some:{published:true,moderationBlocked:false,OR:[{name:match},{description:match},{kind:match}]}}},...(matchedSpecialties.length?[{businessSpecialties:{hasSome:matchedSpecialties}}]:[]),{AND:terms.map(term=>({OR:[{name:containsTerm(term)},{makerBio:containsTerm(term)},{makerTown:containsTerm(term)},{makerItems:{some:{published:true,moderationBlocked:false,OR:[{name:containsTerm(term)},{description:containsTerm(term)},{kind:containsTerm(term)}]}}}]}))}]}]:[])]};
 const productSupplier={...supplier,AND:[...classification,...(mode==='makers'&&eligibleTypes?[{businessType:{in:eligibleTypes}}]:[])]};
 const nonMenuOffering:Prisma.MakerItemWhereInput={OR:[{supplier:{businessType:{notIn:[...venueOnlyTypes]}}},{kind:'Food gifts'}]};
 // Directory browsing is business-first. Only search offerings on explicit intent.
 const showItems = shouldListOfferings({
   mode, articlesOnly, providersOnly, keyword:!!q, department:!!department,
   itemFilter:!!(kind || maxPrice || dietary),
 });
 const itemWhere:Prisma.MakerItemWhereInput={published:true,moderationBlocked:false,...(mode!=='gifting'?{kind:{in:[...makerKinds]}}:{}),...(maxPrice?{price:{lte:maxPrice}}:{}),...(dietary?{dietaryTags:{has:dietary}}:{}),supplier:mode==='all'?{...supplier,AND:classification}:mode==='dining'?{...supplier,AND:classification,businessType:{in:venueOnlyTypes.filter(t=>!type||t===type)}}:productSupplier,AND:[...(q?terms.map(term=>({OR:[...original.flatMap(text=>[{name:text},{description:text},{kind:text}]),{name:containsTerm(term)},{description:containsTerm(term)},{kind:containsTerm(term)},{supplier:{OR:[{name:containsTerm(term)},{makerTown:containsTerm(term)}]}}]})):[]),...(mode==='gifting'?[giftItem]:[]),...((mode==='products'||mode==='makers')?[nonMenuOffering]:[]),...(kind?[{kind}]:[])]};
 const showBusinesses=!articlesOnly&&['all','dining','makers','gifting'].includes(mode);
 const offset=(page-1)*24;
 const [prospectResult,makerResult,itemResult,storyResult,businessCount,itemCount]=await Promise.allSettled([
 mode==='products'?Promise.resolve([] as PublicProspect[]):specialty||articlesOnly||providersOnly?Promise.resolve([] as PublicProspect[]):listProspects(mode,q,area,page,{type,kind}),
 showBusinesses?prisma.supplier.findMany({where:businessWhere,select:{id:true,name:true,makerTown:true,makerHandle:true,makerBio:true,businessType:true,businessSpecialties:true,businessOfferingLabels:true,businessLogo:true,businessCover:true,publicMapLatitude:true,publicMapLongitude:true},skip:offset,take:25,orderBy:sort==='newest'?[{createdAt:'desc'},{id:'asc'}]:[{name:'asc'},{id:'asc'}]}):Promise.resolve([]),
 showItems?prisma.makerItem.findMany({where:itemWhere,select:{...publicItemSelect,supplier:{select:{name:true,makerHandle:true,makerTown:true,businessType:true}}},skip:offset,take:25,orderBy:sort==='price-low'?[{price:{sort:'asc',nulls:'last'}},{id:'asc'}]:sort==='price-high'?[{price:{sort:'desc',nulls:'last'}},{id:'asc'}]:sort==='name'?[{name:'asc'},{id:'asc'}]:[{createdAt:'desc'},{id:'asc'}]}):Promise.resolve([]),
 mode==='all'&&!providersOnly&&(!department||!!department.type)?prisma.blog.findMany({where:{published:true,isDeleted:false,supplier:{...supplier,AND:classification},...(q?{AND:terms.map(term=>({OR:[...original.flatMap(text=>[{title:text},{excerpt:text}]),{title:containsTerm(term)},{excerpt:containsTerm(term)},{category:containsTerm(term)},{supplier:{name:containsTerm(term)}}]}))}:{})},select:{id:true,title:true,excerpt:true,slug:true,supplier:{select:{name:true,makerHandle:true}}},skip:offset,take:25,orderBy:[{publishedAt:'desc'},{id:'asc'}]}):Promise.resolve([]),
 showBusinesses?prisma.supplier.count({where:businessWhere}):Promise.resolve(0),
 showItems?prisma.makerItem.count({where:itemWhere}):Promise.resolve(0),
 ]);
 const businessTotal=businessCount.status==='fulfilled'?businessCount.value:undefined,itemTotal=itemCount.status==='fulfilled'?itemCount.value:undefined;
 const prospects=prospectResult.status==='fulfilled'?prospectResult.value:[],makers=makerResult.status==='fulfilled'?makerResult.value:[],items=itemResult.status==='fulfilled'?itemResult.value:[],stories=storyResult.status==='fulfilled'?storyResult.value:[];
 const pins=makers.slice(0,24).flatMap(m=>{
  const lat=m.publicMapLatitude,lon=m.publicMapLongitude;
  if(!m.makerHandle||lat===null||lon===null||!validPublicCoordinates(lat,lon))return [];
  return [{id:m.id,name:m.name,handle:m.makerHandle,area:m.makerTown||'Sri Lanka',location:'Customer location',lat,lon,category:businessTypeLabel(m.businessType)}];
 });
 const pages=Math.ceil(Math.max(businessTotal||0,itemTotal||0)/24);
 const visibleItems=items.slice(0,24);
 const products=visibleItems.filter(item=>mode==='gifting'||item.kind==='Food gifts'||!isVenueOnly(item.supplier.businessType));
 const dishes=visibleItems.filter(item=>mode!=='gifting'&&item.kind!=='Food gifts'&&isVenueOnly(item.supplier.businessType));
 const notes=mode==='all'&&!providersOnly&&!department&&page===1&&!area&&!specialty&&!type&&(q||articlesOnly)?fieldNotes.filter(n=>[n.title,n.excerpt,n.category].some(v=>v.toLowerCase().includes(q.toLowerCase()))):[];
 const unavailable=[prospectResult,makerResult,itemResult,storyResult].some(r=>r.status==='rejected');
 for(const result of [prospectResult,makerResult,itemResult,storyResult])if(result.status==='rejected')console.error('Discovery query failed',result.reason);
 const atlasMatches=mode==='all'&&!providersOnly&&!department&&!articlesOnly&&page===1&&q&&!area&&!specialty&&!type?matchDishes(q,await getPublishedDishes().catch(error=>{console.error('Atlas search unavailable',error);return []})):[];
 const guideMatches=mode==='all'&&!providersOnly&&!department&&page===1&&!specialty&&!type&&(q||articlesOnly)?matchGuides(await readPublishedContent('guide').catch(error=>{console.error('Guide search unavailable',error);return []}),q,area):[];
 const hasResults=prospects.length+makers.length+items.length+stories.length+notes.length+atlasMatches.length+guideMatches.length>0,more=[prospects,makers,items,stories].some(r=>r.length>24);
 const href=(extra:Record<string,string>)=>path+'?'+new URLSearchParams({...(q?{q}:{}),...(area?{area}:{}),...(!department&&kind?{kind}:{}),...(!department&&type?{type}:{}),...(specialty?{specialty}:{}),...(maxPrice?{maxPrice:String(maxPrice)}:{}),...(dietary?{dietary}:{}),...(sort?{sort}:{}),...(articlesOnly?{scope:'articles'}:providersOnly?{scope:'providers'}:{}),...extra});
 const activeFilters = [
   ['q', q], ['area', area], ['kind', !department && kind],
   ['type', !department && type && businessTypeLabels[type]], ['specialty', specialty],
   ['maxPrice', maxPrice && 'Up to LKR ' + maxPrice], ['dietary', dietary],
   ['sort', sort && directorySortLabels[sort]],
   ['scope', articlesOnly ? 'Articles' : providersOnly ? 'Providers' : ''],
 ] as const;
 const filtered=!!(sort||dietary||maxPrice||q||area||(!department&&kind)||(!department&&type)||specialty||articlesOnly||providersOnly||page>1);
 const showEditorial=!providersOnly&&(!department||department.mode==='dining'||department.mode==='gifting'||department.mode==='makers'||department.type==='food_brand')&&page===1&&!kind&&!specialty&&!articlesOnly&&mode!=='products';
 const listed=showEditorial?await editorialListings():undefined;
 const editorialCount=showEditorial?(((mode==='all'&&!department)||mode==='dining'?editorialMatches('dining',q,area,type,listed).length:0)+(mode==='gifting'?editorialMatches('gifting',q,area,type,listed).length:0)+(mode==='makers'||department?.type==='food_brand'?editorialMatches('makers',q,area,type,listed).length:0)):0;
 const links = department || filtered || unavailable ? [] : [
   ...makers.slice(0,24).filter(m=>m.makerHandle).map(m=>({name:m.name,path:'/makers/'+m.makerHandle})),
   ...[...products,...dishes].map(i=>({name:i.name,path:makerItemPath(i.supplier.makerHandle,i.slug)})),
   ...prospects.slice(0,24).map(b=>({name:b.name,path:'/places/'+encodeURIComponent(b.id)})),
 ];
 return <div className="fp26-shell fp26-directory fp-charcoal-discovery">
 {links.length>0&&<script type="application/ld+json" dangerouslySetInnerHTML={{__html:serializeJsonLd(collectionJsonLd(path,title,description,links))}}/>}
 <EditorialHeader eyebrow={eyebrow} title={title} description={description} photo={!filtered&&(mode!=='all'||department)?photo:undefined}/>
 {!unavailable&&q&&<TrackView event="search" params={{list:path,results:(businessTotal||0)+(itemTotal||0),filtered:activeFilters.some(([key,value])=>key!=='q'&&!!value)}}/>}
 {!unavailable&&visibleItems.length>0&&<TrackView event="view_item_list" params={{item_list_name:path,results:itemTotal,page}}/>}
 {department&&<DepartmentNav active={department.slug}/>}

 <DirectoryFilters key={JSON.stringify([path,q,area,kind,type,specialty,articlesOnly,providersOnly,maxPrice,dietary,sort])} path={path}
  className="fp-finder fp26-filters fp-taxonomy-filters fp-brand-filters"
  activeFilters={[!department&&kind,!department&&type,specialty,maxPrice,dietary,sort,articlesOnly||providersOnly].filter(Boolean).length}
  search={<>
   {!department&&kind&&mode!=='makers'&&mode!=='products'&&<input type="hidden" name="kind" value={kind}/>}
 {!department&&type&&mode!=='all'&&mode!=='makers'&&mode!=='products'&&mode!=='gifting'&&<input type="hidden" name="type" value={type}/>}
   <label className="fp-directory-keyword"><span>{settings.search}</span><div><Search size={19} aria-hidden="true"/><input name="q" defaultValue={q} maxLength={100} placeholder={settings.placeholder} type="search" list="directory-keyword-options" autoComplete="off"/><datalist id="directory-keyword-options">{Object.values(specialtyLabels).map(label=><option key={label} value={label}/>)}</datalist></div></label>
   <label className="fp-directory-location"><span>Town or area</span><div><MapPin size={19} aria-hidden="true"/><input name="area" list="directory-area-options" autoComplete="off" defaultValue={area} maxLength={100} placeholder="All of Sri Lanka"/><AreaSuggestions id="directory-area-options"/></div></label>
  </>}
  filters={<>
   {!department&&mode==='all'&&<label className="fp-filter-select"><span id="discovery-scope-label">What are you looking for?</span><select name="scope" defaultValue={articlesOnly?"articles":providersOnly?"providers":""} aria-labelledby="discovery-scope-label"><option value="">Everything</option><option value="dining">Restaurants & cafés</option><option value="dishes">Dishes & food culture</option><option value="providers">Independent makers & local providers</option><option value="makers">Brands & makers</option><option value="products">Products</option><option value="articles">Articles & guides</option><option value="guides">Comparisons & meal ideas</option><option value="live">Live serving stops</option><option value="gifting">Gift suppliers</option></select></label>}
   {!department&&(mode==='all'||mode==='makers'||mode==='products'||mode==='gifting')&&<label className="fp-filter-select"><span id="discovery-type-label">Business type</span><select name="type" defaultValue={type||''} aria-labelledby="discovery-type-label"><option value="">Any business type</option>{(eligibleTypes||businessTypes).map(t=><option key={t} value={t}>{businessTypeLabels[t]}</option>)}</select></label>}
   {!department&&(mode==='makers'||mode==='products')&&<label className="fp-filter-select"><span id="discovery-kind-label">Food category</span><select name="kind" defaultValue={kind||''} aria-labelledby="discovery-kind-label"><option value="">Any food category</option>{makerKinds.map(k=><option key={k} value={k}>{k}</option>)}</select></label>}
   <label className="fp-filter-select"><span id="discovery-specialty-label">Business speciality</span><select name="specialty" defaultValue={specialty||''} aria-labelledby="discovery-specialty-label"><option value="">Any speciality</option>{(mode==='gifting'?giftSpecialties:businessSpecialties).map(s=><option key={s} value={s}>{specialtyLabels[s]}</option>)}</select></label>
   {!providersOnly&&!articlesOnly&&<label className="fp-filter-select"><span>Maximum listed product price (LKR)</span><input type="number" name="maxPrice" min={1} max={100000000} defaultValue={maxPrice} placeholder="Any price"/></label>}
   {mode!=='all'&&<label className="fp-filter-select"><span>Dietary attribute (business-declared)</span><select name="dietary" defaultValue={dietary||''}><option value="">Any</option>{dietaryTags.map(tag=><option value={tag} key={tag}>{dietaryLabels[tag]}</option>)}</select></label>}
   <label className="fp-filter-select"><span id="discovery-sort-label">Sort by</span><select name="sort" defaultValue={sort||''} aria-labelledby="discovery-sort-label"><option value="">Recommended</option>{directorySorts.map(value=><option key={value} value={value}>{directorySortLabels[value]}</option>)}</select></label>
  </>}/>
 {dietary&&<p className="fp26-meta">Dietary attributes apply to listed products only and are reported by businesses. Confirm ingredients and cross-contact directly; this is not an allergy guarantee.</p>}
 {maxPrice&&<p className="fp26-meta">Price filter applies to products and menu items with a listed price, not business profiles or editorial results.</p>}
 {!department&&mode==='dining'&&<nav className="fp26-topicnav fp26-filter-tabs" aria-label="Business type">{[undefined,...(eligibleTypes||[])].map(t=><Link key={t||'all'} aria-current={type===t?'page':undefined} href={href({type:t||''})}>{t?businessTypeLabels[t]:'All business types'}</Link>)}</nav>}

 {!department&&mode==='makers'&&<p className="my-4"><Link className="fp26-textlink" href="/requests/guest">Request catering, bulk or custom food quotes</Link></p>}
 <div id="discovery-results" className="fp26-resultbar scroll-mt-28" data-query={q} data-kind={kind||''} data-type={type||''} data-specialty={specialty||''}><p role="status">{q&&<>Search results for “{q}” · </>}{area&&<>{area} · </>}{!hasResults&&editorialCount===0&&!unavailable?'No matches':resultSummary(showBusinesses?businessTotal:undefined,showItems?itemTotal:undefined)}</p>{filtered&&<Link href={path} prefetch={false} className="fp26-textlink">Clear filters</Link>}</div>
 {filtered && activeFilters.some(([,value])=>value) && (
   <nav aria-label="Remove a search filter" className="my-4 flex flex-wrap gap-2">
     {activeFilters.map(([key,value])=>value ? (
       <Link key={key} href={withoutFilter(href({}),key)} prefetch={false}
         aria-label={'Remove '+value+' filter'}
         className="inline-flex min-h-11 max-w-full items-center gap-2 rounded-full border border-border px-4 text-sm hover:bg-secondary">
         <span className="break-words">{value}</span><span aria-hidden="true">×</span>
       </Link>
     ):null)}
   </nav>
 )}
 {unavailable&&(hasResults||editorialCount>0)&&<p role="status" className="fp26-meta mt-4">Some results could not be loaded. <Link href={href({})} prefetch={false} className="underline">Retry search</Link></p>}{unavailable&&!hasResults&&editorialCount===0&&<section className="fp26-empty" role="status"><div><h2>Let’s try that search again.</h2><p>We couldn’t load your results right now. Refresh the page or explore the food guides.</p></div><Link href={href({})} prefetch={false} className="fp26-textlink">Retry search <ArrowUpRight size={16}/></Link><Link href="/guides" className="fp26-textlink">Food guides</Link></section>}
 {mode==='makers'&&!department&&page===1&&!filtered&&makerResult.status==='fulfilled'&&makers.length===0&&<section className="fp-brand-invitation"><div><p className="fp26-label">The owner-managed directory</p><h2 className="font-heading text-3xl">Your favourite brand could be here.</h2><p>No owner-managed food brand portfolios have been published in this directory yet. Explore the independently curated references below, or start your own free business page.</p></div><Link href="/join" className="fp26-action">Create a business portfolio <ArrowRight size={18}/></Link></section>}
 {!!pins.length&&<details className="mt-5 rounded-2xl border border-border p-5">
  <summary className="cursor-pointer font-semibold">Map of business results · {pins.length} on this page</summary>
  <p className="my-3 text-sm">Only businesses with owner-published locations appear here.</p>
  <FoodMap pins={pins}/>
 </details>}
 {path==='/discover'&&!filtered&&!unavailable&&<SponsoredBusinesses/>}
 {makers.length>0&&<section id="makers-results" className="fp26-guide-section"><SectionHeading title={providersOnly?'Independent food providers':mode==='dining'?'Restaurants, cafés & dining businesses':mode==='gifting'?'Businesses offering food gifts':'Owner-managed businesses'}/><div className="fp-listings">
   {makers.slice(0,24).map(m=><BusinessCard key={m.id} business={m}
     labels={[...new Set([...m.businessSpecialties.map(specialtyLabel),...m.businessOfferingLabels])]}/>)}
 </div></section>}
 {guideMatches.length>0&&<section className="fp26-guide-section"><SectionHeading title="Food guides & comparisons"/><GuideCards entries={guideMatches}/></section>}
 {atlasMatches.length>0&&<section className="fp26-guide-section"><SectionHeading title="Food Atlas"/><DishCards entries={atlasMatches}/></section>}
 {products.length>0&&<section className="fp26-guide-section"><SectionHeading title={mode==='gifting'?'Discover food gifts':mode==='products'?'Available listings':'Matching products'}/><div className="journal-item-grid">{products.slice(0,24).map(item=><MakerItemCard key={item.id} item={item} handle={item.supplier.makerHandle} makerName={item.supplier.name} makerTown={item.supplier.makerTown}/>)}</div></section>}
 {dishes.length>0&&<section className="fp26-guide-section"><SectionHeading title="Menu discoveries"/><div className="journal-item-grid">{dishes.slice(0,24).map(item=><MakerItemCard key={item.id} item={item} handle={item.supplier.makerHandle} makerName={item.supplier.name} makerTown={item.supplier.makerTown} menuItem/>)}</div></section>}
 {prospects.length>0&&<section className="fp26-guide-section"><SectionHeading title={settings.list}/><div className="fp26-resultgrid">{prospects.slice(0,24).map(b=><ProspectCard key={b.id} business={b}/>)}</div><p className="fp26-meta">Reviewed business details. Confirm current offerings directly.</p></section>}
 {(stories.length>0||notes.length>0)&&<section className="fp26-guide-section"><SectionHeading title="Articles"/><div className="fp26-resultgrid">{stories.slice(0,24).map(story=><article className="fp26-index" key={story.id}><p className="fp26-label">{story.supplier?.name}</p><h3><Link href={'/makers/'+story.supplier?.makerHandle+'/stories/'+story.slug}>{story.title}</Link></h3><p>{story.excerpt}</p></article>)}{notes.map(n=><article className="fp26-index" key={n.slug}><p className="fp26-label">FreshPick editorial</p><h3><Link href={notePath(n)}>{n.title}</Link></h3><p>{n.excerpt}</p></article>)}</div></section>}
 {!hasResults&&!unavailable&&editorialCount===0&&<section className="fp26-empty"><div><h2>{filtered?articlesOnly?'No matching articles yet.':'No matching listings yet.':mode==='makers'?'The directory is opening.':'Verified listings are being added.'}</h2><p>{filtered?'Try a nearby town, a different keyword or reset your filters.':'We are adding food businesses to FreshPick. You can suggest a missing business or explore the journal.'}</p></div><Link className="fp26-textlink" href={filtered?path:'/contact'}>{filtered?'Browse all results':'Suggest a business'} <ArrowUpRight size={16}/></Link></section>}
 {showEditorial&&((mode==='all'&&!department)||mode==='dining')&&<EditorialPicks group="dining" q={q} area={area} type={type} listed={listed}/>}
 {showEditorial&&mode==='gifting'&&<EditorialPicks group="gifting" q={q} area={area} type={type} listed={listed}/>
 }
 {showEditorial&&(mode==='makers'||department?.type==='food_brand')&&<EditorialPicks group="makers" q={q} area={area} type={type} listed={listed}/>}
 {!department&&(mode==='all'||mode==='dining')&&!filtered&&<OccasionShelf/>}
 {(page>1||more)&&<nav className="fp26-pagination" aria-label="Result pages">{page>1&&<Link href={href({page:String(page-1)})}><ArrowLeft size={16}/> Previous</Link>}<span aria-current="page">Page {page}{pages>1?' of '+pages:''}</span>{more&&<Link href={href({page:String(page+1)})}>Next <ArrowRight size={16}/></Link>}</nav>}
 
 {!department&&!filtered&&<section className="fp26-guide-section" aria-labelledby="discovery-next-steps"><h2 id="discovery-next-steps" className="editorial-title">{mode==='dining'?'How can I find places to eat in Sri Lanka?':mode==='makers'?'How can I discover independent Sri Lankan food brands?':mode==='products'?'How can I discover local food products?':mode==='gifting'?'Where can I find Sri Lankan food gifts?':'How do I find a local business in Sri Lanka?'}</h2><p className="fp26-deck">{mode==='dining'?'Explore published restaurant and café profiles and independent editorial references. Search by town or food preference, then contact the venue directly to confirm menus, opening hours and reservations.':mode==='makers'?'Discover food businesses, their published offerings and clearly labelled editorial references. Contact each business directly about ingredients, availability and custom requests.':mode==='products'?'Browse products published by food businesses. Follow the listing to learn about the maker and its public contact channels. Confirm prices, stock and arrangements directly with the business.':mode==='gifting'?'Explore food gift creators and their published offerings. Ask the business directly about contents, quantities, personalisation and lead times.':'Search by town or choose a business type. Owner-managed profiles show details shared by the business. Open a profile to see its contact options and confirm hours, prices or availability directly.'}</p><nav className="fp26-directory-tools" aria-label="Related food discoveries">{(mode==='dining'?[['/locations/colombo','Food in Colombo'],['/food-atlas','Traditional Sri Lankan dishes'],['/explore/coffee-cafes','Cafés and coffee shops']]:mode==='makers'?[['/food-products','Local food products'],['/explore/food-brands','Independent food brands'],['/for-businesses','List your food business']]:mode==='products'?[['/makers','Meet local food makers'],['/explore/groceries','Groceries'],['/guides','Food guides and comparisons']]:mode==='gifting'?[['/explore/bakeries','Bakeries and cakes'],['/makers','Food brands and makers'],['/guides','Food guides']]:[['/eat-drink','Restaurants and cafés'],['/food-atlas','Sri Lankan Food Atlas'],['/makers','Food brands and makers']]).map(([url,label])=><Link key={url} href={url}>{label} <ArrowUpRight size={16} aria-hidden="true"/></Link>)}</nav></section>}
 {page===1&&!filtered&&<GuideShelf slugs={mode==='dining'?['a-table-for-two','the-bread-window']:settings.guide} heading="Useful reads" compact/>}
 </div>;
}