import {sellsProducts} from '@/lib/offeringModel';
import { activePlacement } from '@/lib/sponsorship';
import {correctionHref} from '@/lib/listingFeedback';
import {Directions,FoodTip} from '@/components/discovery/DiscoveryLinks';
import {dietaryTags,dietaryLabels} from '@/lib/productIntake';
import {formatMakerPrice} from '@/lib/makers';
import {TrackedContact} from '@/components/discovery/DiscoveryTracking';
import {DiscoveryView} from '@/components/discovery/DiscoveryTracking';
import BusinessMedia from '@/components/makers/BusinessMedia';
import ProfileHero from '@/components/listings/ProfileHero';
import ContactList,{type ContactEntry} from '@/components/listings/ContactList';
import RelatedListings from '@/components/listings/RelatedListings';
import {supplierListing} from '@/lib/listingView';
import {relatedListings} from '@/lib/relatedListings';
import {similarListings} from '@/lib/similarCategory';
import {ShareDiscovery} from '@/components/discovery/ShareDiscovery';
import {absoluteUrl} from '@/lib/config/site';
import {businessMediaSource,readArticleCover} from '@/lib/businessMedia';
import { TriedButton } from '@/components/discovery/FoodPassport';
import { SavePick } from '@/components/makers/SavedPicks';
import Link from 'next/link';
import { ArrowRight, ShoppingBag } from 'lucide-react';
import { notFound } from 'next/navigation';
import { MakerItemCard } from '@/components/makers/MakerCards';
import { findPublicMaker, publicItemSelect } from '@/lib/makerQueries';
import prisma from '@/lib/prisma';
import { makerContactLinks } from '@/lib/makerContacts';
import {businessTypeLabel,isVenueOnly} from '@/lib/businessTypes';
import { specialtyLabel } from '@/lib/businessSpecialties';
import { pageMetadata, breadcrumbJsonLd, serializeJsonLd } from '@/lib/seo';
import {businessPresentation,businessDescription,businessJsonLd} from '@/lib/businessPresentation';
import RequestButtons from '@/components/requests/RequestButtons';
import {publicPhone} from '@/lib/makerContacts';
import {requestProducts} from '@/lib/requestOptions';

export const dynamic = 'force-dynamic';
type Props = { params: Promise<{ handle: string }> };

export async function generateMetadata({ params }: Props) {
  const maker = await findPublicMaker((await params).handle);
  if (!maker) return { title: 'Maker unavailable', robots: { index: false } };
  return pageMetadata({
    title: [maker.name,businessTypeLabel(maker.businessType),maker.makerTown].filter(Boolean).join(' · '), description: businessDescription(maker),
    path: `/makers/${maker.makerHandle}`,image:businessMediaSource(maker.businessCover)||businessMediaSource(maker.businessLogo),
  });
}

export default async function MakerPage({ params }: Props) {
  const { handle } = await params;
  const maker = await findPublicMaker(handle);
  if (!maker) notFound();

  const [placement, items, stories] = await Promise.all([
    prisma.supplier.findFirst({where:{id:maker.id,...activePlacement()},select:{id:true}}),
    !sellsProducts(maker) ? [] : prisma.makerItem.findMany({
      where: { supplierId: maker.id, published: true, moderationBlocked: false }, orderBy: { createdAt: 'desc' }, select: publicItemSelect,
    }),
    prisma.blog.findMany({
      where: { supplierId: maker.id, published: true, isDeleted: false }, orderBy: { publishedAt: 'desc' },
      select: { id: true, slug: true, title: true, excerpt: true, category:true, publishedAt:true, featuredImage:true },
    }),
  ]);

  const links = makerContactLinks(maker, maker.name, `/makers/${handle}`);
  const venue=isVenueOnly(maker.businessType);
  const services=sellsProducts(maker)?[]:maker.businessOfferingLabels;
  const presentation=businessPresentation(maker.businessType,maker.offeringModel);
  const prices=items.flatMap(item=>item.price==null?[]:[Number(item.price)]).sort((a,b)=>a-b);
  const labels=dietaryTags.filter(tag=>items.some(item=>item.dietaryTags.includes(tag)));
  const leadItem = items.find(item => item.image);
  const menuFirst=items.length>0&&!venue;
  const hasContact=!!(links.whatsappHref||links.emailHref||links.phoneHref||links.website||links.instagram||links.facebook||links.tiktok);
  const chat=links.whatsappHref&&{supplierId:maker.id,href:links.whatsappHref,target:'_blank',rel:'noopener noreferrer'};
  const call=links.phoneHref&&{supplierId:maker.id,href:links.phoneHref};
  // The WhatsApp buttons the owner turned on. Without a valid number the contact links below are used instead.
  const requestOptions=publicPhone(maker.makerWhatsApp)?maker.requestOptions:[];
  const listing = supplierListing(maker, leadItem?.image)!;
  const similar = similarListings(maker.businessType);
  const related = await relatedListings({ id: maker.id, category: similar.where, area: maker.makerTown })
    .catch(error => { console.error('Related listings unavailable', error); return null; });
  const contacts: ContactEntry[] = ([
    ['whatsapp', links.whatsappHref], ['phone', links.phoneHref], ['email', links.emailHref], ['website', links.website],
    ['instagram', links.instagram], ['facebook', links.facebook], ['tiktok', links.tiktok],
  ] as const).flatMap(([kind, href]) => href ? [{ kind, href }] : []);
  const orderLabel = venue ? 'View menu & order' : 'Browse products & order';
  return <><div className="fp-maker-profile fp26-shell fpl-profile fpl-discovery" data-business-type={maker.businessType}><DiscoveryView supplierId={maker.id} category={maker.businessType}/>
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:serializeJsonLd(businessJsonLd(maker))}}/>
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:serializeJsonLd(breadcrumbJsonLd([{name:presentation.directoryLabel,path:presentation.directory},{name:maker.name,path:`/makers/${handle}`}]))}}/>
    <nav className="fpl-crumbs" aria-label="Breadcrumb"><Link href={presentation.directory}>{presentation.directoryLabel}</Link><span aria-hidden="true">/</span><span>{businessTypeLabel(maker.businessType)}</span></nav>
    <ProfileHero listing={listing} location={[maker.makerTown, maker.makerFulfilment].filter(Boolean).join(' · ')}>
      <p className="fpl-profile-note">{menuFirst ? 'FreshPick storefront, managed by the business.' : 'This page is managed by the business.'}{placement && ' Sponsored · This business pays for placement on Discover.'}</p>
      {!!maker.businessSpecialties?.length && <ul aria-label="Business specialities" className="fpl-tags">{maker.businessSpecialties.map(s=><li key={s}><Link href={'/discover?specialty='+encodeURIComponent(s)}>{specialtyLabel(s)}</Link></li>)}</ul>}
      {!services.length&&!!maker.businessOfferingLabels?.length&&<p className="fpl-profile-note">{maker.businessOfferingLabels.join(' · ')}</p>}
      <div className="fp-order-hero-actions fpl-actions">
        {items.length>0?<Link href={`/makers/${handle}/menu`} className="fp-order-primary"><ShoppingBag size={20} aria-hidden="true"/><span>{orderLabel}</span><ArrowRight size={20} aria-hidden="true"/></Link>:hasContact&&!requestOptions.length?<a href="#connect-business" className="fpl-button">{presentation.action}</a>:null}
        <RequestButtons supplierId={maker.id} businessName={maker.name} options={requestOptions} noticeHours={maker.requestNoticeHours} products={requestProducts(items,maker.makerWhatsApp)} quiet={items.length>0}/>
        {chat&&!requestOptions.length&&<TrackedContact {...chat} className="fp-contact-link fp-store-contact">WhatsApp</TrackedContact>}
        {call&&<TrackedContact {...call} className="fp-contact-link fp-store-contact">Call</TrackedContact>}
        <SavePick href={`/makers/${handle}`} title={maker.name} kind={businessTypeLabel(maker.businessType)} className="fpl-save"/>
        <ShareDiscovery compact title={maker.name} url={absoluteUrl(`/makers/${handle}`)} track={{event:'share_business',id:maker.id}}/>
        <span className="fpl-tried"><TriedButton href={`/makers/${handle}`} title={maker.name} visit /></span>
      </div>
      {leadItem && <Link href={`/makers/${handle}/items/${leadItem.slug}`} className="fpl-featured">Featured offering · {leadItem.name} <ArrowRight size={16} aria-hidden="true"/></Link>}
    </ProfileHero>
    <nav className="fp-portfolio-nav fpl-chips" aria-label="Business portfolio sections">{items.length>0&&<a href="#maker-items">{presentation.navigation} ({items.length})</a>}{services.length>0&&<a href="#business-services">Services</a>}<a href="#portfolio-about">About</a>{stories.length>0&&<a href="#maker-stories">Stories ({stories.length})</a>}<a href="#connect-business">Contact</a></nav>
    <div className="fpl-columns">
    <div className="fpl-main">
    {items.length>0&&<section id="maker-items">
      <div className="fpl-home-head"><h2>{presentation.section}</h2><span className="fpl-muted text-sm">{items.length} {items.length === 1 ? "item" : "items"}</span></div>
      {[...new Set(items.map(item=>item.kind))].map(kind=><div key={kind} className="mt-4"><h3 className="mb-3 text-lg font-semibold text-fp-charcoal">{kind}</h3><div className="journal-item-grid">{items.filter(item=>item.kind===kind).map(item=><MakerItemCard key={item.id} handle={handle} item={item} menuItem={venue&&item.kind!=='Food gifts'}/>)}</div></div>)}
    </section>}
    {services.length>0&&<section id="business-services" className="fpl-panel"><h2>Services</h2><ul className="fp-services">{services.map(service=><li key={service}>{service}</li>)}</ul></section>}
    <section id="portfolio-about" className="fpl-panel">
        <h2>About {maker.name}</h2>
        <p>{maker.makerBio||"Explore this business’s public contact information and ask about its offerings directly."}</p>
        <dl className="fp-store-facts">
          <div><dt>Based in</dt><dd>{maker.makerTown||"Sri Lanka"}</dd></div>
          {!!maker.makerFulfilment&&<div><dt>How to buy or visit</dt><dd>{maker.makerFulfilment}</dd></div>}
          {!!prices.length&&<div><dt>Listed prices</dt><dd>{formatMakerPrice(prices[0])}{prices[0]!==prices[prices.length-1]?' – '+formatMakerPrice(prices[prices.length-1]):''} across {prices.length} priced {prices.length===1?'item':'items'}</dd></div>}
          {!!labels.length&&<div><dt>Labelled by the business</dt><dd>{labels.map(tag=>dietaryLabels[tag]).join(' · ')}</dd></div>}
        </dl>
        <p className="fpl-muted">Confirm hours, availability and any dietary needs directly with the business.</p>
    </section>
    {stories.length > 0 && <section id="maker-stories" className="fpl-panel">
      <h2>Articles from the business</h2>
      <div className="divide-y divide-border border-y border-border">
        {stories.map(story => <Link key={story.id} href={`/makers/${handle}/stories/${story.slug}`} className="block px-2 py-4 hover:bg-fp-canvas">
          {readArticleCover(story.featuredImage)&&<BusinessMedia src={readArticleCover(story.featuredImage)?.url} alt={readArticleCover(story.featuredImage)?.alt||""} className="fp-story-thumbnail"/>}<p className="fp-kicker mb-1">{story.category||"Business journal"}{story.publishedAt?` · ${new Intl.DateTimeFormat("en-LK",{dateStyle:"medium",timeZone:"Asia/Colombo"}).format(story.publishedAt)}`:""}</p><h3 className="font-serif text-xl text-fp-charcoal">{story.title}</h3>
          <p className="mt-1 break-words text-sm text-muted-foreground">{story.excerpt}</p>
        </Link>)}
      </div>
    </section>}
    </div>
    <aside id="connect-business" className="fpl-panel" aria-labelledby="contact-heading">
      <h2 id="contact-heading">{presentation.contact}</h2><p className="fpl-muted">{presentation.hint}</p>
      <ContactList contacts={contacts} supplierId={maker.id}/>
      {!hasContact&&<p className="text-sm">Ordering coming soon. This provider has not yet added public contact details.</p>}
      <div className="fpl-panel-links">
        {hasContact&&<Link href={'/requests?supplier='+encodeURIComponent(maker.id)}>Request a quotation</Link>}
        <Directions lat={maker.publicMapLatitude} lon={maker.publicMapLongitude}/>
        <Link href={correctionHref(`/makers/${handle}`)}>Report incorrect details</Link>
        <FoodTip path={'/makers/'+handle}/>
      </div>
    </aside>
    </div>
    {related&&<>
      <RelatedListings title={similar.title} listings={related.similar} href={similar.href} linkLabel="Explore this category"/>
      {related.town&&<RelatedListings title={'More businesses in '+related.town} listings={related.inTown} href={'/discover?'+new URLSearchParams({area:related.town})} linkLabel={'All in '+related.town}/>}
    </>}
  </div>
  {(requestOptions.length>0||chat||call)&&<div className="fp-sticky-contact">
    {requestOptions.length>0?<RequestButtons supplierId={maker.id} businessName={maker.name} options={requestOptions.slice(0,1)} noticeHours={maker.requestNoticeHours} products={requestProducts(items,maker.makerWhatsApp)}/>:<>
      {chat&&<TrackedContact {...chat} className="fp26-action">WhatsApp {maker.name}</TrackedContact>}
      {call&&<TrackedContact {...call} className="fp-contact-link">Call</TrackedContact>}
    </>}
  </div>}
  </>;
}
