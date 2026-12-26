import {sellsProducts} from '@/lib/offeringModel';
import { activePlacement } from '@/lib/sponsorship';
import {correctionHref} from '@/lib/listingFeedback';
import {Directions,FoodTip} from '@/components/discovery/DiscoveryLinks';
import {dietaryTags,dietaryLabels} from '@/lib/productIntake';
import {formatMakerPrice} from '@/lib/makers';
import {TrackedContact} from '@/components/discovery/DiscoveryTracking';
import {DiscoveryView} from '@/components/discovery/DiscoveryTracking';
import BusinessMedia from '@/components/makers/BusinessMedia';
import {businessMediaSource,readArticleCover} from '@/lib/businessMedia';
import { TriedButton } from '@/components/discovery/FoodPassport';
import { SavePick } from '@/components/makers/SavedPicks';
import Link from 'next/link';
import { ArrowRight, ShoppingBag } from 'lucide-react';
import { notFound } from 'next/navigation';
import { MakerItemCard, MakerPhoto } from '@/components/makers/MakerCards';
import { findPublicMaker, publicItemSelect } from '@/lib/makerQueries';
import prisma from '@/lib/prisma';
import { makerContactLinks } from '@/lib/makerContacts';
import ContactLinks from '@/components/makers/ContactLinks';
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
  return <><div className="fp-maker-profile fp2-storefront editorial-wrap space-y-10 py-10 md:py-16" data-business-type={maker.businessType}><DiscoveryView supplierId={maker.id} category={maker.businessType}/>
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:serializeJsonLd(businessJsonLd(maker))}}/>
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:serializeJsonLd(breadcrumbJsonLd([{name:presentation.directoryLabel,path:presentation.directory},{name:maker.name,path:`/makers/${handle}`}]))}}/>
    {businessMediaSource(maker.businessCover)&&<BusinessMedia src={maker.businessCover} alt="" className="fp-business-cover" priority/>}
    <header className={`journal-storefront lux-storefront ${leadItem ? "lux-storefront-photo" : ""} ${menuFirst?"fp-menu-first-hero":""}`}><div className="lux-storefront-copy">
      <Link href={presentation.directory} className="fp-storefront-back block w-fit text-sm font-semibold text-fp-charcoal underline">{presentation.directoryLabel}</Link>
      {businessMediaSource(maker.businessLogo)&&<BusinessMedia src={maker.businessLogo} alt="" className="fp-business-logo"/>}
      {placement && <p className="mt-4 font-semibold">Sponsored · This business pays for placement on Discover.</p>}
      <p className="fp-kicker mt-6">{menuFirst?"FreshPick storefront":"Independent business portfolio"} · {businessTypeLabel(maker.businessType)}</p><h1 className="mt-3 font-serif text-4xl text-fp-charcoal md:text-6xl">{maker.name}</h1>
      <div className="fp-order-hero-actions flex flex-wrap items-center gap-3">
        {items.length>0?<Link href={`/makers/${handle}/menu`} className="fp-order-primary"><ShoppingBag size={20} aria-hidden="true"/><span>{venue?'View menu & order':'Browse products & order'}</span><ArrowRight size={20} aria-hidden="true"/></Link>:hasContact?<a href="#connect-business" className="fp26-action">{presentation.action}</a>:null}
        {chat&&!requestOptions.length&&<TrackedContact {...chat} className="fp-contact-link fp-store-contact">WhatsApp</TrackedContact>}
        {call&&<TrackedContact {...call} className="fp-contact-link fp-store-contact">Call</TrackedContact>}
        <TriedButton href={`/makers/${handle}`} title={maker.name} visit />
        <SavePick href={`/makers/${handle}`} title={maker.name} kind={businessTypeLabel(maker.businessType)}/>
      </div>
      <RequestButtons supplierId={maker.id} businessName={maker.name} options={requestOptions} noticeHours={maker.requestNoticeHours} products={requestProducts(items,maker.makerWhatsApp)} quiet={items.length>0}/>
        <p className="mt-3 text-sm font-medium">{[maker.makerTown, maker.makerFulfilment].filter(Boolean).join(' · ')}</p>
      {!services.length&&!!maker.businessOfferingLabels?.length&&<p className="mt-4 text-sm">{maker.businessOfferingLabels.join(' · ')}</p>}
       {!!maker.businessSpecialties?.length && <ul aria-label="Business specialities" className="mt-4 flex flex-wrap gap-2">{maker.businessSpecialties.map(s=><li key={s}><Link className="inline-flex min-h-11 items-center rounded-full border border-border px-3 text-sm text-fp-charcoal hover:underline" href={'/discover?specialty='+encodeURIComponent(s)}>{specialtyLabel(s)}</Link></li>)}</ul>}
      </div>{leadItem && <Link href={`/makers/${handle}/items/${leadItem.slug}`} className="lux-storefront-feature"><MakerPhoto image={leadItem.image} name={leadItem.name} priority={!businessMediaSource(maker.businessCover)}/><span>Featured offering · {leadItem.name} <span aria-hidden="true">↗</span></span></Link>}
    </header>
    <nav className="fp-portfolio-nav" aria-label="Business portfolio sections">{items.length>0&&<a href="#maker-items">{presentation.navigation} ({items.length})</a>}{services.length>0&&<a href="#business-services">Services</a>}<a href="#portfolio-about">About</a>{stories.length>0&&<a href="#maker-stories">Stories ({stories.length})</a>}<a href="#connect-business">Contact</a></nav>
    {items.length>0&&<section id="maker-items">
      <div className="fp-section-head"><h2 className="editorial-title">{presentation.section}</h2><span className="fp-kicker">{items.length} {items.length === 1 ? "item" : "items"}</span></div>
      {[...new Set(items.map(item=>item.kind))].map(kind=><div key={kind} className="mt-6"><h3 className="mb-3 text-lg font-semibold text-fp-charcoal">{kind}</h3><div className="journal-item-grid">{items.filter(item=>item.kind===kind).map(item=><MakerItemCard key={item.id} handle={handle} item={item} menuItem={venue&&item.kind!=='Food gifts'}/>)}</div></div>)}
    </section>}
    {services.length>0&&<section id="business-services"><div className="fp-section-head"><h2 className="editorial-title">Services</h2></div><ul className="fp-services">{services.map(service=><li key={service}>{service}</li>)}</ul></section>}
    <section id="portfolio-about" className="fp-store-about">
      <div>
        <h2>About {maker.name}</h2>
        <p>{maker.makerBio||"Explore this business’s public contact information and ask about its offerings directly."}</p>
        <dl className="fp-store-facts">
          <div><dt>Based in</dt><dd>{maker.makerTown||"Sri Lanka"}</dd></div>
          {!!maker.makerFulfilment&&<div><dt>How to buy or visit</dt><dd>{maker.makerFulfilment}</dd></div>}
          {!!prices.length&&<div><dt>Listed prices</dt><dd>{formatMakerPrice(prices[0])}{prices[0]!==prices[prices.length-1]?' – '+formatMakerPrice(prices[prices.length-1]):''} across {prices.length} priced {prices.length===1?'item':'items'}</dd></div>}
          {!!labels.length&&<div><dt>Labelled by the business</dt><dd>{labels.map(tag=>dietaryLabels[tag]).join(' · ')}</dd></div>}
        </dl>
        <p className="text-sm">Confirm hours, availability and any dietary needs directly with the business.</p>
        <div className="flex flex-wrap items-center gap-x-5 text-sm font-semibold">
          <Directions lat={maker.publicMapLatitude} lon={maker.publicMapLongitude}/>
          <FoodTip path={'/makers/'+handle}/>
        </div>
      </div>
      <div id="connect-business"><h2>{presentation.contact}</h2><p className="fp26-meta mb-4">{presentation.hint}</p><ContactLinks links={links} supplierId={maker.id}/>{hasContact&&<Link className="fp26-textlink mt-4" href={'/requests?supplier='+encodeURIComponent(maker.id)}>Request a quotation</Link>}<Link className="mt-3 block text-sm font-medium underline underline-offset-4" href={correctionHref(`/makers/${handle}`)}>Report incorrect details</Link>{!hasContact&&<p className="mt-3 text-sm">Ordering coming soon. This provider has not yet added public contact details.</p>}</div>
    </section>
    {stories.length > 0 && <section id="maker-stories">
      <div className="fp-section-head"><h2 className="editorial-title">Articles from the business</h2></div>
      <div className="mt-4 divide-y divide-border border-y border-border">
        {stories.map(story => <Link key={story.id} href={`/makers/${handle}/stories/${story.slug}`} className="block px-2 py-4 hover:bg-fp-canvas">
          {readArticleCover(story.featuredImage)&&<BusinessMedia src={readArticleCover(story.featuredImage)?.url} alt={readArticleCover(story.featuredImage)?.alt||""} className="fp-story-thumbnail"/>}<p className="fp-kicker mb-1">{story.category||"Business journal"}{story.publishedAt?` · ${new Intl.DateTimeFormat("en-LK",{dateStyle:"medium",timeZone:"Asia/Colombo"}).format(story.publishedAt)}`:""}</p><h3 className="font-serif text-xl text-fp-charcoal">{story.title}</h3>
          <p className="mt-1 break-words text-sm text-muted-foreground">{story.excerpt}</p>
        </Link>)}
      </div>
    </section>}
  </div>
  {(chat||call)&&<div className="fp-sticky-contact">
    {chat&&<TrackedContact {...chat} className="fp26-action">WhatsApp {maker.name}</TrackedContact>}
    {call&&<TrackedContact {...call} className="fp-contact-link">Call</TrackedContact>}
  </div>}
  </>;
}
