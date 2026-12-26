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
import {EditorialHeader} from '@/components/discovery/Editorial';
import {SocialLinks} from '@/components/discovery/Directory';
import {DiscoveryView} from '@/components/discovery/DiscoveryTracking';
import RequestButtons from '@/components/requests/RequestButtons';
import {publicPhone} from '@/lib/makerContacts';
import {pageMetadata,privateMetadata,serializeJsonLd,breadcrumbJsonLd} from '@/lib/seo';
export const dynamic='force-dynamic';
const find=cache(async(id:string)=>{if(!/^[-a-z0-9]{1,120}$/.test(id))return null;return prisma.discoveryProspect.findFirst({where:{...publicProspectWhere,id},select:{...publicProspectSelect,whatsapp:true,requestOptions:true}})});
const canonical=cache(async(id:string)=>prisma.supplier.findFirst({where:{...publicMakerWhere,canonicalProspects:{some:{id,...publicProspectWhere}}},select:{makerHandle:true}}));
export async function generateMetadata({params}:{params:Promise<{id:string}>}){const {id}=await params;const b=await find(id);if(b&&(await canonical(id))?.makerHandle)return privateMetadata;return b?pageMetadata({title:b.name,path:'/places/'+id,description:[b.category,b.area,b.products].filter(Boolean).join(' · ').slice(0,155)}):privateMetadata;}
export default async function Place({params}:{params:Promise<{id:string}>}){
 const {id}=await params;const b=await find(id);if(!b)notFound();
 // A claimed listing has moved to the owner's page for good.
 const linked=await canonical(id);if(linked?.makerHandle)permanentRedirect('/makers/'+linked.makerHandle);
 const ordering=!!publicPhone(b.whatsapp)&&b.requestOptions.length>0;
 const hasLinks=[publicLink(b.website),publicLink(b.instagram,'instagram.com'),publicLink(b.facebook,'facebook.com'),publicLink(b.tiktok,'tiktok.com')].some(Boolean);
 return <div className="fp26-shell pb-12">
  <DiscoveryView prospectId={b.id} category={b.category}/>
  <script type="application/ld+json" dangerouslySetInnerHTML={{__html:serializeJsonLd(breadcrumbJsonLd([{name:'Discover',path:'/discover'},{name:b.name,path:'/places/'+b.id}]))}}/><script type="application/ld+json" dangerouslySetInnerHTML={{__html:serializeJsonLd({"@context":"https://schema.org","@type":"WebPage",name:b.name,url:absoluteUrl("/places/"+b.id),inLanguage:'en-LK',isPartOf:{'@id':absoluteUrl('/#website')},about:{"@type":"Organization",name:b.name,...(publicLink(b.website)?{url:publicLink(b.website)}:{}),description:b.products||b.category}})}}/>
  <nav className="fp26-pagination" aria-label="Breadcrumb"><Link href="/discover">Discover</Link><span>/ {b.category}</span></nav>
  <EditorialHeader eyebrow={b.category} title={b.name} description={b.area||'Sri Lanka'}/>
  <p className="fp26-meta mb-4">Unclaimed listing · This business does not manage this page.</p>
  <MapCredit id={b.id}/>
  {ordering&&<RequestButtons prospectId={b.id} businessName={b.name} options={b.requestOptions}/>}
  <div className="mb-4"><SavePick href={"/places/"+b.id} title={b.name} kind="Business"/></div>
  <div className="fp26-profilegrid">
   <section><h2 className="editorial-title">What they offer</h2>{b.products?<p className="mt-4 leading-7">{b.products}</p>:<p className="mt-4">Contact the business for details of its current offering.</p>}<p className="fp26-meta mt-5">Information reviewed {b.reviewedAt?.toLocaleDateString('en-GB',{timeZone:'Asia/Colombo',day:'numeric',month:'long',year:'numeric'})}. This is an independent profile, not an owner-claimed listing or endorsement.</p></section>
   <aside id="connect"><h2>{diningCategories.includes(b.category)?'Contact the venue':'Contact the business'}</h2><p>Contact this business through its official channels. Confirm current prices, availability and arrangements directly. {ordering?'A WhatsApp request is not confirmed until the business replies.':'FreshPick does not yet process reservations.'}</p>{hasLinks?<SocialLinks business={b} track/>:<p>No verified contact link is available yet.</p>}<Link href={'/contact?type=suggest&topic=food-tip&page='+encodeURIComponent('/places/'+b.id)} className="fp26-textlink mt-4">Suggest a correction <ArrowUpRight size={16}/></Link></aside>
  </div>
  <div className="fp26-empty"><div><h2>Own this business?</h2><p>Claim the page to manage it, take WhatsApp requests and add your products.</p></div><Link href={'/claim/listing/'+encodeURIComponent(b.id)} className="fp26-textlink">Claim this business <ArrowUpRight size={16}/></Link></div>
  <p className="fp26-meta mt-4">Prefer to have this listing taken down? <Link className="fp26-textlink" href={'/claim/listing/'+encodeURIComponent(b.id)+'?action=remove'}>Request removal</Link></p>
 </div>;
}
