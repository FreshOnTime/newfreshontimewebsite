import { availabilityLabel } from '@/lib/listingAvailability';
import {correctionHref} from '@/lib/listingFeedback';
import {DiscoveryView} from '@/components/discovery/DiscoveryTracking';
import {ShareDiscovery} from '@/components/discovery/ShareDiscovery';
import {absoluteUrl} from '@/lib/config/site';
import { packLabel } from '@/lib/packPrice';
import { TriedButton } from '@/components/discovery/FoodPassport';
import { SavePick } from '@/components/makers/SavedPicks';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { BatchDetails, MakerPhoto, MakerItemCard } from '@/components/makers/MakerCards';
import { findPublicMaker, publicItemSelect } from '@/lib/makerQueries';
import ProductEnquiry from '@/components/makers/ProductEnquiry';
import ContactLinks from '@/components/makers/ContactLinks';
import { makerContactLinks } from '@/lib/makerContacts';
import { formatMakerPrice, makerImageSrc, makerItemPath, openBatches } from '@/lib/makers';
import prisma from '@/lib/prisma';
import {sellsProducts} from '@/lib/offeringModel';
import {isVenueOnly} from '@/lib/businessTypes';
import { pageMetadata,serializeJsonLd,breadcrumbJsonLd } from '@/lib/seo';
import {offeringJsonLd} from '@/lib/searchDiscovery';
import {dietaryTags,dietaryLabels} from '@/lib/productIntake';
import {splitPhotoCredit} from '@/lib/photoCredit';

export const dynamic = 'force-dynamic';
type Props = { params: Promise<{ handle: string; slug: string }> };
const findItem = cache(async (handle: string, slug: string) => {
  const maker = await findPublicMaker(handle);
  if (!maker || !sellsProducts(maker)) return null;
  const item = await prisma.makerItem.findFirst({
    where: { supplierId: maker.id, slug, published: true, moderationBlocked: false },
    select: {
      ...publicItemSelect,
      batches: { where: openBatches(), orderBy: { readyAt: 'asc' } },
    },
  });
  return item ? { maker, item } : null;
});

export async function generateMetadata({ params }: Props) {
  const { handle, slug } = await params;
  const result = await findItem(handle, slug);
  if (!result) return { title: 'Item unavailable', robots: { index: false } };
  return pageMetadata({
    title: `${result.item.name} by ${result.maker.name}`,
    description: splitPhotoCredit(result.item.description).text.slice(0, 160), path: makerItemPath(handle, slug),
    image: makerImageSrc(result.item.image),
  });
}

export default async function MakerItemPage({ params }: Props) {
  const { handle, slug } = await params;
  const result = await findItem(handle, slug);
  if (!result) notFound();
  const { item, maker } = result;
  const related = await prisma.makerItem.findMany({ where: {supplierId: maker.id, published: true, moderationBlocked: false, slug: {not: slug}}, orderBy: [{createdAt: 'desc'}, {id:'asc'}], take: 3, select: publicItemSelect });
  const gift=item.kind==='Food gifts';
  const venue=isVenueOnly(maker.businessType)&&!gift;
  const links = makerContactLinks(maker, item.name, makerItemPath(handle,slug), item);
  const {text:description,credit}=splitPhotoCredit(item.description);
  return <div className="fp-item-page editorial-wrap py-10 md:py-16"><DiscoveryView supplierId={maker.id} itemId={item.id} category={item.kind}/><script type="application/ld+json" dangerouslySetInnerHTML={{__html:serializeJsonLd(breadcrumbJsonLd([{name:gift?"Food gifts":venue?"Eat & drink":"Food products",path:gift?"/gifting":venue?"/eat-drink":"/food-products"},{name:maker.name,path:"/makers/"+handle},{name:item.name,path:makerItemPath(handle,slug)}]))}}/><script type="application/ld+json" dangerouslySetInnerHTML={{__html:serializeJsonLd(offeringJsonLd({path:makerItemPath(handle,slug),name:item.name,description,kind:item.kind,venue,makerHandle:handle,image:makerImageSrc(item.image),price:item.price}))}}/>
    <nav aria-label="Breadcrumb" className="journal-breadcrumb"><Link href={gift?"/gifting":venue?"/eat-drink":"/food-products"}>{gift?"Food gifts":venue?"Eat & drink":"Products"}</Link><span aria-hidden="true">/</span><Link href={`/makers/${handle}`}>{maker.name}</Link><span aria-hidden="true">/</span><span aria-current="page">{item.name}</span></nav>
    <div className="journal-item-layout mt-5 grid items-start gap-8 lg:grid-cols-2">
      <div className="journal-item-photo lux-item-visual"><MakerPhoto image={item.image} name={item.name} priority />{credit&&item.image&&<p className="fp-photo-credit-line">Photo: <a href={credit.sourceUrl} target="_blank" rel="noopener noreferrer">{credit.author}</a>, <a href={credit.licenseUrl} target="_blank" rel="noopener noreferrer license">{credit.license}</a></p>}</div>
      <div className="space-y-4 journal-item-info">
        <p className="fp26-label">{item.kind}</p>
        <h1 className="break-words">{item.name}</h1>
        <p className="fp-item-seller">{venue?"Served by":"Sold by"} <Link href={`/makers/${handle}`}>{maker.name}</Link></p>
        <div className="journal-item-order lux-order-panel !bg-fp-charcoal !text-white">
          <p className="journal-price !text-fp-leaf">{item.price != null ? formatMakerPrice(item.price) : 'Contact the business for a price'}</p>
          {packLabel(item) && <p className="text-sm">{packLabel(item)}</p>}
          <p>{venue ? 'Menu item · ' : item.madeToOrder ? 'Made to order · ' : item.batches.length ? 'Open for preorders · ' : ''}{availabilityLabel(item.availabilityConfirmedAt)}</p>
          <p className="text-sm">{[maker.makerTown, maker.makerFulfilment].filter(Boolean).join(' · ')}</p>
          <ProductEnquiry supplierId={maker.id} itemId={item.id} name={item.name} price={item.price?.toString()??null} path={makerItemPath(handle,slug)} whatsapp={links.whatsapp} email={links.email} label={gift?"Enquire about this gift":"Enquire"}/>
          <ContactLinks links={{...links,emailHref:undefined}} showWhatsApp={false} supplierId={maker.id} itemId={item.id}/>
          <p className="text-xs text-fp-on-dark-muted">{venue?"Confirm menu prices, availability and reservations directly with the venue.":"Confirm price, availability, collection or delivery and refunds directly with the business. FreshPick does not take payment."}</p>
        </div>
        <div className="fp-item-actions">
          <SavePick href={makerItemPath(handle, slug)} title={item.name} kind={venue?"Menu item":"Product"} />
          <TriedButton href={makerItemPath(handle,slug)} title={item.name} />
          <ShareDiscovery title={item.name} url={absoluteUrl(makerItemPath(handle,slug))} track={{event:'share_product',id:item.id}}/>
        </div>
        <details open className="lux-detail"><summary>About this item</summary><p className="whitespace-pre-wrap break-words leading-7">{description}</p>{item.dietaryTags.length>0&&<div className="mt-3"><p className="text-sm font-semibold">Business-declared dietary attributes</p><p className="text-sm">{dietaryTags.filter(tag=>item.dietaryTags.includes(tag)).map(tag=>dietaryLabels[tag]).join(' · ')}</p><p className="text-xs text-muted-foreground">Confirm ingredients and cross-contact with the business. These attributes are not allergy certifications.</p></div>}</details>
        {!venue&&item.batches.length>0&&<details open className="lux-detail">
          <summary>Current batches</summary>
          <div className="mt-3 grid gap-3">
            {item.batches.map(batch => <div key={batch.id} className="rounded-xl border border-border p-4">
              <BatchDetails batch={batch} itemName={item.name} phone={links.whatsapp ?? null} supplierId={maker.id} itemId={item.id} itemPath={makerItemPath(handle,slug)} />
            </div>)}
          </div>
        </details>}
        <Link className="my-3 block text-sm font-medium underline underline-offset-4" href={correctionHref(makerItemPath(handle, slug))}>Report incorrect details</Link>
      </div>
    </div>
    {related.length > 0 && <section className="fp-section"><div className="fp-section-head"><h2>More from {maker.name}</h2><Link href={`/makers/${handle}`} className="fp-inline">{venue?"View venue":"View business"}</Link></div><div className="journal-item-grid">{related.map(entry => <MakerItemCard key={entry.id} handle={handle} item={entry} menuItem={isVenueOnly(maker.businessType)&&entry.kind!=='Food gifts'}/>)}</div></section>}
  </div>;
}
