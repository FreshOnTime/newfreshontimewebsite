import { availabilityLabel } from '@/lib/listingAvailability';
import {correctionHref} from '@/lib/listingFeedback';
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { sellsProducts } from "@/lib/offeringModel";
import prisma from "@/lib/prisma";
import { findPublicMaker } from "@/lib/makerQueries";
import { makerItemPath } from "@/lib/makers";
import { pageMetadata, breadcrumbJsonLd, serializeJsonLd } from "@/lib/seo";
import { absoluteUrl } from "@/lib/config/site";
import MenuActions from "@/components/makers/MenuActions";
import ContactLinks from "@/components/makers/ContactLinks";
import { makerContactLinks } from "@/lib/makerContacts";
import { menuEnquiry } from "@/lib/storefrontShare";
import { DiscoveryView } from "@/components/discovery/DiscoveryTracking";
import VendorMenuOrder from "@/components/makers/VendorMenuOrder";
import {isVenueOnly} from "@/lib/businessTypes";
import {splitPhotoCredit} from "@/lib/photoCredit";
import {requestProducts} from "@/lib/requestOptions";
export const dynamic = "force-dynamic";
type Props = { params: Promise<{ handle: string }> };
export async function generateMetadata({ params }: Props) {
  const { handle } = await params,
    m = await findPublicMaker(handle);
  return m
    ? pageMetadata({
        title: m.name + (isVenueOnly(m.businessType) ? " | Menu and offerings" : " | Product catalogue"),
        description:
          "Explore the published offerings from " +
          m.name +
          ". Contact the business directly for current availability.",
        path: "/makers/" + handle + "/menu",
      })
    : { title: "Menu unavailable", robots: { index: false } };
}
export default async function Page({ params }: Props) {
  const { handle } = await params,
    m = await findPublicMaker(handle);
  if (!m) notFound();
  if (!sellsProducts(m)) redirect("/makers/" + handle);
  const items = await prisma.makerItem.findMany({
    where: { supplierId: m.id, published: true, moderationBlocked: false },
    select: {
      id: true,
      slug: true,
      name: true,
      kind: true,
      description: true,
      availabilityConfirmedAt: true,
      price: true,
      image: true,
      contactWhatsApp: true,
      contactEmail: true,
      contactPhone: true,
    },
    orderBy: [{ kind: "asc" }, { name: "asc" }, { id: "asc" }],
    take: 250,
  });
  const venue = isVenueOnly(m.businessType);
  const kinds = [...new Set(items.map((i) => i.kind))];
  const menuPath = "/makers/" + handle + "/menu";
  const menuSchema = venue ? {
    "@context": "https://schema.org",
    "@type": "Menu",
    "@id": absoluteUrl(menuPath) + "#menu",
    name: m.name + " menu and offerings",
    url: absoluteUrl(menuPath),
    inLanguage: "en-LK",
    hasMenuSection: kinds.map((kind) => ({
      "@type": "MenuSection",
      name: kind,
      hasMenuItem: items
        .filter((item) => item.kind === kind)
        .map((item) => ({
          "@type": "MenuItem",
          name: item.name,
          description: splitPhotoCredit(item.description).text,
          url: absoluteUrl(makerItemPath(handle, item.slug)),
          ...(item.price !== null
            ? {
                offers: {
                  "@type": "Offer",
                  price: item.price.toString(),
                  priceCurrency: "LKR",
                },
              }
            : {}),
        })),
    })),
  } : {"@context":"https://schema.org","@type":"ItemList",name:m.name+" product catalogue",itemListElement:items.map((item,index)=>({"@type":"ListItem",position:index+1,url:absoluteUrl(makerItemPath(handle,item.slug)),name:item.name}))};
  return (
    <div className="fp26-shell fp-vendor-menu py-8 print:bg-white print:text-black">
      <DiscoveryView supplierId={m.id} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(menuSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd(
            breadcrumbJsonLd([
              { name: "Local businesses", path: "/makers" },
              { name: m.name, path: "/makers/" + handle },
              { name: venue?"Menu":"Products", path: menuPath },
            ]),
          ),
        }}
      />
      <header className="fp-order-menu-header rounded-3xl p-6 sm:p-10">
        <p className="fp-order-menu-kicker">
          FreshPick · {venue?"Menu & order":"Products & order"}
        </p>
        <h1 className="mt-3 font-heading text-4xl sm:text-6xl">{m.name}</h1>
        <p className="mt-3">{m.makerTown || "Sri Lanka"}</p>
        <p className="mt-4 max-w-xl text-base">Choose your items, select quantities and review your order. The business confirms pricing and availability directly.</p>
        <div className="mt-5 flex flex-wrap gap-3 print:hidden">
          <Link href={"/makers/" + handle} className="fp-order-menu-back">
            Visit business profile
          </Link>
          <MenuActions />
        </div>
      </header>
      <section
        className="fp-order-menu-contacts print:hidden"
        aria-label="Contact this business"
      >
        <Link className="my-3 block text-sm font-medium underline underline-offset-4" href={correctionHref(`/makers/${handle}/menu`)}>Report incorrect details</Link>
        <ContactLinks
          links={makerContactLinks(m, m.name, "/makers/" + handle + "/menu")}
          supplierId={m.id}
        />
      </section>
      {!items.length && <p className="mt-6">No published offerings yet.</p>}
      <VendorMenuOrder
        supplierId={m.id}
        phone={m.makerWhatsApp}
        requests={m.requestOptions.includes('orders') ? { businessName: m.name, options: m.requestOptions, noticeHours: m.requestNoticeHours, products: requestProducts(items, m.makerWhatsApp) } : undefined}
        handle={handle}
        url={absoluteUrl(menuPath)}
        items={items.map((item) => ({
          ...item,
          availability: availabilityLabel(item.availabilityConfirmedAt),
          price: item.price === null ? null : item.price.toString(),
          enquiry: menuEnquiry(m, handle, item),
        }))}
      />
      <p className="mt-6 text-sm text-muted-foreground print:text-black">
        Prices and availability are business-published and may change. Contact
        the business directly. Up to 250 published offerings.
      </p>
    </div>
  );
}
