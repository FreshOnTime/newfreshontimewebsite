import MapCredit from '@/components/discovery/MapCredit';
import Link from 'next/link';
import {SavePick} from '@/components/makers/SavedPicks';
import {notFound,permanentRedirect} from 'next/navigation';
import {absoluteUrl} from '@/lib/config/site';
import {cache} from 'react';
import {ArrowUpRight} from 'lucide-react';
import prisma from '@/lib/prisma';
import {publicMakerWhere} from '@/lib/makers';
import {publicProspectWhere,publicProspectSelect,diningCategories,publicLink} from '@/lib/discovery';
import {DiscoveryView,TrackedContact} from '@/components/discovery/DiscoveryTracking';
import {ShareDiscovery} from '@/components/discovery/ShareDiscovery';
import RequestButtons from '@/components/requests/RequestButtons';
import ProfileHero from '@/components/listings/ProfileHero';
import ContactList,{type ContactEntry} from '@/components/listings/ContactList';
import ClaimBanner from '@/components/listings/ClaimBanner';
import RelatedListings from '@/components/listings/RelatedListings';
import {prospectListing} from '@/lib/listingView';
import {relatedListings} from '@/lib/relatedListings';
import {placeTitle,placeDescription,placeJsonLd} from '@/lib/placeSeo';
import {townPageFor,townDepartments} from '@/lib/townPages';
import {similarListings} from '@/lib/similarCategory';
import {businessTypeForCategory} from '@/lib/requestOptions';
import {pageMetadata,privateMetadata,serializeJsonLd,breadcrumbJsonLd} from '@/lib/seo';
export const dynamic='force-dynamic';
const find=cache(async(id:string)=>{if(!/^[-a-z0-9]{1,120}$/.test(id))return null;return prisma.discoveryProspect.findFirst({where:{...publicProspectWhere,id},select:{...publicProspectSelect,whatsapp:true,requestOptions:true}})});
const canonical=cache(async(id:string)=>prisma.supplier.findFirst({where:{...publicMakerWhere,canonicalProspects:{some:{id,...publicProspectWhere}}},select:{makerHandle:true}}));
export async function generateMetadata({params}:{params:Promise<{id:string}>}){const {id}=await params;const b=await find(id);if(b&&(await canonical(id))?.makerHandle)return privateMetadata;return b?pageMetadata({title:placeTitle(b),path:'/places/'+id,description:placeDescription(b)}):privateMetadata;}
export default async function Place({params}:{params:Promise<{id:string}>}){
 const {id}=await params;const b=await find(id);if(!b)notFound();
 // A claimed listing has moved to the owner's page for good.
 const linked=await canonical(id);if(linked?.makerHandle)permanentRedirect('/makers/'+linked.makerHandle);
 const listing=prospectListing(b);
 const path='/places/'+b.id;
 const ordering=listing.options.length>0;
 const links=[['website',publicLink(b.website)],['instagram',publicLink(b.instagram,'instagram.com')],['facebook',publicLink(b.facebook,'facebook.com')],['tiktok',publicLink(b.tiktok,'tiktok.com')]] as const;
 const contacts:ContactEntry[]=links.flatMap(([kind,href])=>href?[{kind,href}]:[]);
 // With no WhatsApp buttons, the best official channel leads.
 const lead=ordering?undefined:contacts[0];
 const leadLabel=lead&&{website:'Visit website',instagram:'Open Instagram',facebook:'Open Facebook',tiktok:'Open TikTok'}[lead.kind as 'website'|'instagram'|'facebook'|'tiktok'];
 const similar=similarListings(businessTypeForCategory(b.category),b.category);
 const related=await relatedListings({id:b.id,category:similar.where,area:b.area}).catch(error=>{console.error('Related listings unavailable',error);return null;});
 const town=await townPageFor(b.category,b.area);
 const crumbs=[{name:'Discover',path:'/discover'},{name:b.category,path:similar.href},...(town?[{name:town.name,path:town.path}]:[])];
 const leadLink=lead&&<TrackedContact prospectId={b.id} href={lead.href} target="_blank" rel="noopener noreferrer" className="fpl-button">{leadLabel}<ArrowUpRight size={17} aria-hidden="true"/></TrackedContact>;
 return <div className="fp26-shell fpl-profile fpl-discovery">
  <DiscoveryView prospectId={b.id} category={b.category}/>
  <script type="application/ld+json" dangerouslySetInnerHTML={{__html:serializeJsonLd(breadcrumbJsonLd([...crumbs.filter((crumb,i)=>!i||crumb.path!=='/discover'),{name:b.name,path}]))}}/><script type="application/ld+json" dangerouslySetInnerHTML={{__html:serializeJsonLd(placeJsonLd(b,path,contacts.map(c=>c.href)))}}/>
  <nav className="fpl-crumbs" aria-label="Breadcrumb">{crumbs.map((crumb,i)=><span key={i} className="contents">{i>0&&<span aria-hidden="true">/</span>}<Link href={crumb.path}>{crumb.name}</Link></span>)}</nav>
  <ProfileHero listing={listing}>
   <p className="fpl-profile-note">This business does not manage this page. <a href="#claim-heading">Is it yours?</a></p>
   <div className="fpl-actions">
    {ordering&&<RequestButtons prospectId={b.id} businessName={b.name} options={b.requestOptions}/>}
    {leadLink}
    <SavePick href={path} title={b.name} kind="Business" className="fpl-save"/>
    <ShareDiscovery compact title={b.name} url={absoluteUrl(path)} track={{event:'share_business',id:b.id}}/>
   </div>
  </ProfileHero>
  <div className="fpl-columns">
   <div className="fpl-main">
    <section className="fpl-panel" aria-labelledby="about-heading">
     <h2 id="about-heading">What they offer</h2>
     {b.products?<p>{b.products}</p>:<p>Contact the business for details of its current offering.</p>}
     <p className="fpl-muted mt-4">Information reviewed {b.reviewedAt?.toLocaleDateString('en-GB',{timeZone:'Asia/Colombo',day:'numeric',month:'long',year:'numeric'})}. This is an independent profile, not an owner-claimed listing or endorsement.</p>
     <MapCredit id={b.id}/>
    </section>
    <section className="fpl-panel" aria-labelledby="location-heading">
     <h2 id="location-heading">Location</h2>
     <p>{b.area||'Sri Lanka'}</p>
     <p className="fpl-muted">Confirm the exact address and opening hours with the business before you visit.</p>
    </section>
   </div>
   <aside id="connect" className="fpl-panel" aria-labelledby="contact-heading">
    <h2 id="contact-heading">{diningCategories.includes(b.category)?'Contact the venue':'Contact the business'}</h2>
    <p className="fpl-muted">Confirm current prices, availability and arrangements directly. {ordering?'A WhatsApp request is not confirmed until the business replies.':'FreshPick does not yet process reservations.'}</p>
    {contacts.length?<ContactList contacts={contacts} prospectId={b.id}/>:<p>No verified contact link is available yet.</p>}
    <div className="fpl-panel-links"><Link href={'/contact?type=suggest&topic=food-tip&page='+encodeURIComponent(path)}>Suggest a correction</Link></div>
   </aside>
  </div>
  <ClaimBanner id={b.id} path={path}/>
  {town&&<p><Link className="fp26-textlink" href={town.path}>See all {town.count} {townDepartments[town.department].many} in {town.name}</Link></p>}
  {related&&<>
   <RelatedListings title={similar.title} listings={related.similar} href={similar.href} linkLabel="Explore this category"/>
   {related.town&&<RelatedListings title={'More businesses in '+related.town} listings={related.inTown} href={'/discover?'+new URLSearchParams({area:related.town})} linkLabel={'All in '+related.town}/>}
  </>}
  {(ordering||leadLink)&&<div className="fp-sticky-contact">{ordering?<RequestButtons prospectId={b.id} businessName={b.name} options={b.requestOptions.slice(0,1)}/>:leadLink}</div>}
 </div>;
}
