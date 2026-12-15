import {Directions,FoodTip} from '@/components/discovery/DiscoveryLinks';
import {dietaryTags,dietaryLabels} from '@/lib/productIntake';
import {formatMakerPrice} from '@/lib/makers';
import {ShareDiscovery} from '@/components/discovery/ShareDiscovery';
import {absoluteUrl} from '@/lib/config/site';
import {DiscoveryView} from '@/components/discovery/DiscoveryTracking';
import BusinessMedia from '@/components/makers/BusinessMedia';
import {businessMediaSource,readArticleCover} from '@/lib/businessMedia';
import { FollowBusiness } from '@/components/discovery/Following';
import { SavePick } from '@/components/makers/SavedPicks';
import Link from 'next/link';
import { ArrowRight, ShoppingBag, ListChecks } from 'lucide-react';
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

  const [items, stories] = await Promise.all([
    prisma.makerItem.findMany({
      where: { supplierId: maker.id, published: true, moderationBlocked: false }, orderBy: { createdAt: 'desc' }, select: publicItemSelect,
    }),
    prisma.blog.findMany({
      where: { supplierId: maker.id, published: true, isDeleted: false }, orderBy: { publishedAt: 'desc' },
      select: { id: true, slug: true, title: true, excerpt: true, category:true, publishedAt:true, featuredImage:true },
    }),
  ]);

  const links = makerContactLinks(maker, maker.name, `/makers/${handle}`);
  const venue=isVenueOnly(maker.businessType);
  const presentation=businessPresentation(maker.businessType);
  const prices=items.flatMap(item=>item.price==null?[]:[Number(item.price)]).sort((a,b)=>a-b);
  const labels=dietaryTags.filter(tag=>items.some(item=>item.dietaryTags.includes(tag)));
  const leadItem = items.find(item => item.image);
  const menuFirst=items.length>0&&!venue;
  const hasContact=!!(links.whatsappHref||links.emailHref||links.phoneHref||links.website||links.instagram||links.facebook||links.tiktok);
  return <div className="fp-maker-profile fp2-storefront editorial-wrap space-y-10 py-10 md:py-16" data-business-type={maker.businessType}><DiscoveryView supplierId={maker.id}/>
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:serializeJsonLd(businessJsonLd(maker))}}/>
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:serializeJsonLd(breadcrumbJsonLd([{name:presentation.directoryLabel,path:presentation.directory},{name:maker.name,path:`/makers/${handle}`}]))}}/>
    {businessMediaSource(maker.businessCover)&&<BusinessMedia src={maker.businessCover} alt="" className="fp-business-cover"/>}
    <header className={`journal-storefront lux-storefront ${leadItem ? "lux-storefront-photo" : ""} ${menuFirst?"fp-menu-first-hero":""}`}><div className="lux-storefront-copy">
      <Link href={presentation.directory} className="fp-storefront-back block w-fit text-sm font-semibold text-brand-green underline">{presentation.directoryLabel}</Link>
      {businessMediaSource(maker.businessLogo)&&<BusinessMedia src={maker.businessLogo} alt="" className="fp-business-logo"/>}
      <p className="fp-kicker mt-6">{menuFirst?"FreshPick storefront":"Independent business portfolio"} · {businessTypeLabel(maker.businessType)}</p><h1 className="mt-3 font-serif text-4xl text-brand-green md:text-6xl">{maker.name}</h1>
      {menuFirst?<div className="fp-order-hero-actions">
        <h2 className="fp-order-hero-heading">{venue?'Explore the menu & order':'Browse products & order'}</h2>
        <p className="fp-order-guide"><ListChecks size={18} aria-hidden="true"/><span>Browse offerings, select quantities and {links.whatsappHref?'continue your order on WhatsApp.':'prepare your order. WhatsApp ordering is coming soon.'}</span></p>
        <Link href={`/makers/${handle}/menu`} className="fp-order-primary"><ShoppingBag size={24} aria-hidden="true"/><span>{venue?'View menu & order':'Browse products & order'}</span><ArrowRight size={24} aria-hidden="true"/></Link>
        {hasContact&&<a href="#connect-business" className="fp-order-secondary">{presentation.action}</a>}
      </div>:<div className="flex flex-wrap items-center gap-3 mt-4"><a href="#connect-business" className="fp26-action">{presentation.action}</a>{items.length>0&&<Link href={`/makers/${handle}/menu`} className="inline-flex min-h-11 items-center border border-border px-4 text-sm font-semibold text-brand-green hover:underline">{venue?'View menu & order':'Browse products & order'}</Link>}</div>}
      <div className="fp-storefront-utility flex flex-wrap items-center gap-x-4 gap-y-2 mt-4"><SavePick href={`/makers/${handle}`} title={maker.name} kind={businessTypeLabel(maker.businessType)} /><FollowBusiness supplierId={maker.id}/><ShareDiscovery title={maker.name} url={absoluteUrl('/makers/'+handle)}/>{hasContact&&<Link className="fp26-textlink" href={'/requests?supplier='+encodeURIComponent(maker.id)}>Request a quotation</Link>}</div>
        <p className="mt-3 text-sm font-medium">{[maker.makerTown, maker.makerFulfilment].filter(Boolean).join(' · ')}</p>
      {!!maker.businessOfferingLabels?.length&&<p className="mt-4 text-sm">{maker.businessOfferingLabels.join(' · ')}</p>}
       {!!maker.businessSpecialties?.length && <ul aria-label="Business specialities" className="mt-4 flex flex-wrap gap-2">{maker.businessSpecialties.map(s=><li key={s}><Link className="inline-flex min-h-11 items-center rounded-full border border-border px-3 text-sm text-brand-green hover:underline" href={'/discover?specialty='+encodeURIComponent(s)}>{specialtyLabel(s)}</Link></li>)}</ul>}
      {maker.makerBio && <p className="mt-4 max-w-2xl whitespace-pre-wrap break-words leading-7 text-muted-foreground">{maker.makerBio}</p>}
      </div>{leadItem && <Link href={`/makers/${handle}/items/${leadItem.slug}`} className="lux-storefront-feature"><MakerPhoto image={leadItem.image} name={leadItem.name}/><span>Featured offering · {leadItem.name} <span aria-hidden="true">↗</span></span></Link>}
    </header>
    <nav className="fp-portfolio-nav" aria-label="Business portfolio sections">{menuFirst&&<Link href={`/makers/${handle}/menu`} className="fp-menu-nav-cta"><ShoppingBag size={16} aria-hidden="true"/> {venue?'Menu & order':'Products & order'}</Link>}<a href="#portfolio-about">About</a>{items.length>0&&<a href="#maker-items">{presentation.navigation} ({items.length})</a>}{stories.length>0&&<a href="#maker-stories">Stories ({stories.length})</a>}<a href="#connect-business">Contact</a></nav>
    <section id="portfolio-about" className="fp-portfolio-about"><div><p className="fp26-label">Meet the business</p><h2 className="font-heading text-3xl">About {maker.name}</h2><p>{maker.makerBio||"Explore this business’s public contact information and ask about its offerings directly."}</p></div><div><p className="fp26-label">Based in</p><p>{maker.makerTown||"Sri Lanka"}</p><p className="fp26-label mt-4">Offerings published</p><p>{items.length}</p></div></section>
    <section className="rounded-2xl bg-[#e7efdb] p-5 text-[#163929] sm:p-7 space-y-3">
      <h2 className="font-serif text-3xl">{venue?'Plan your visit':'Before you order'}</h2>
      {!!prices.length&&<p>Listed prices · <strong>{formatMakerPrice(prices[0])}{prices[0]!==prices[prices.length-1]?' – '+formatMakerPrice(prices[prices.length-1]):''}</strong> across {prices.length} priced {prices.length===1?'item':'items'}</p>}
      {!!labels.length&&<p>Options labelled by the business · {labels.map(tag=>dietaryLabels[tag]).join(' · ')}</p>}
      <p className="text-sm">Confirm hours, availability and any dietary needs directly with the business.</p>
      <div className="flex flex-wrap items-center gap-x-5 text-sm font-semibold">
        <Directions lat={maker.publicMapLatitude} lon={maker.publicMapLongitude}/>
        <FoodTip path={'/makers/'+handle}/>
      </div>
    </section>
    {items.length>0&&!menuFirst&&<section className="fp2-menu-band fp-order-banner rounded-2xl bg-[#191c19] p-5 text-[#f5f8f0] sm:p-7"><p className="text-xs font-semibold uppercase tracking-widest text-[#a9db76]">FreshPick storefront</p><h2 className="mt-2 text-2xl font-semibold">Explore the menu &amp; order</h2><p className="mt-2 text-sm text-[#c7d3c2]">Browse offerings, select quantities and continue your order on WhatsApp when the business has a number.</p><Link className="fp-order-primary mt-4" href={`/makers/${handle}/menu`}><ShoppingBag size={20} aria-hidden="true"/> <span>{venue?'View menu & order':'Browse products & order'}</span><ArrowRight size={20} aria-hidden="true"/></Link></section>}
    <section id="connect-business" className="fp26-panel"><h2>{presentation.contact}</h2><p className="fp26-meta mb-4">{presentation.hint}</p><ContactLinks links={links} supplierId={maker.id}/>{!links.whatsappHref&&!links.phoneHref&&!links.emailHref&&!links.website&&!links.instagram&&!links.facebook&&!links.tiktok&&<p className="mt-3 text-sm">Ordering coming soon. This provider has not yet added public contact details.</p>}</section>
    {items.length===0&&<section className="fp-portfolio-empty"><h2 className="font-heading text-2xl">Offerings are coming soon.</h2><p>No products or menu items have been published yet. Use the public contact options to ask the business directly.</p></section>}
    {items.length>0&&<section id="maker-items">
      <div className="fp-section-head"><h2 className="editorial-title">{presentation.section}</h2><span className="fp-kicker">{items.length} {items.length === 1 ? "item" : "items"}</span></div>
      {[...new Set(items.map(item=>item.kind))].map(kind=><div key={kind} className="mt-6"><h3 className="mb-3 text-lg font-semibold text-brand-green">{kind}</h3><div className="journal-item-grid">{items.filter(item=>item.kind===kind).map(item=><MakerItemCard key={item.id} handle={handle} item={item} menuItem={venue&&item.kind!=='Food gifts'}/>)}</div></div>)}
    </section>}
    {stories.length > 0 && <section id="maker-stories">
      <div className="fp-section-head"><h2 className="editorial-title">Articles from the business</h2></div>
      <div className="mt-4 divide-y divide-border border-y border-border">
        {stories.map(story => <Link key={story.id} href={`/makers/${handle}/stories/${story.slug}`} className="block px-2 py-4 hover:bg-brand-cream">
          {readArticleCover(story.featuredImage)&&<BusinessMedia src={readArticleCover(story.featuredImage)?.url} alt={readArticleCover(story.featuredImage)?.alt||""} className="fp-story-thumbnail"/>}<p className="fp-kicker mb-1">{story.category||"Business journal"}{story.publishedAt?` · ${new Intl.DateTimeFormat("en-LK",{dateStyle:"medium",timeZone:"Asia/Colombo"}).format(story.publishedAt)}`:""}</p><h3 className="font-serif text-xl text-brand-green">{story.title}</h3>
          <p className="mt-1 break-words text-sm text-muted-foreground">{story.excerpt}</p>
        </Link>)}
      </div>
    </section>}
  </div>;
}
