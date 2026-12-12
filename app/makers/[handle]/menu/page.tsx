import Link from "next/link";
import { notFound } from "next/navigation";
import prisma from "@/lib/prisma";
import { findPublicMaker } from "@/lib/makerQueries";
import { formatMakerPrice, makerItemPath } from "@/lib/makers";
import { pageMetadata, breadcrumbJsonLd, serializeJsonLd } from "@/lib/seo";
import { absoluteUrl } from "@/lib/config/site";
import MenuActions from "@/components/makers/MenuActions";
import ContactLinks from "@/components/makers/ContactLinks";
import { makerContactLinks } from "@/lib/makerContacts";
import { menuEnquiry } from "@/lib/storefrontShare";
import {
  DiscoveryView,
  TrackedContact,
} from "@/components/discovery/DiscoveryTracking";
export const dynamic = "force-dynamic";
type Props = { params: Promise<{ handle: string }> };
export async function generateMetadata({ params }: Props) {
  const { handle } = await params,
    m = await findPublicMaker(handle);
  return m
    ? pageMetadata({
        title: m.name + " | Food menu and offerings",
        description:
          "Explore the published food offerings from " +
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
  const items = await prisma.makerItem.findMany({
    where: { supplierId: m.id, published: true, moderationBlocked: false },
    select: {
      id: true,
      slug: true,
      name: true,
      kind: true,
      description: true,
      price: true,
      contactWhatsApp: true,
      contactEmail: true,
      contactPhone: true,
    },
    orderBy: [{ kind: "asc" }, { name: "asc" }, { id: "asc" }],
    take: 250,
  });
  const kinds = [...new Set(items.map((i) => i.kind))];
  const menuPath = "/makers/" + handle + "/menu";
  const menuSchema = {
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
          description: item.description,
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
  };
  return (
    <div className="fp26-shell py-8 print:bg-white print:text-black">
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
              { name: "Food businesses", path: "/makers" },
              { name: m.name, path: "/makers/" + handle },
              { name: "Menu", path: menuPath },
            ]),
          ),
        }}
      />
      <header className="rounded-3xl bg-[#191c19] p-6 text-[#f5f8f0] print:bg-white print:text-black sm:p-10">
        <p className="text-[#a9db76] print:text-black">
          FreshPick · Digital menu
        </p>
        <h1 className="mt-3 font-heading text-4xl sm:text-6xl">{m.name}</h1>
        <p className="mt-3">{m.makerTown || "Sri Lanka"}</p>
        <div className="mt-5 flex flex-wrap gap-3 print:hidden">
          <Link href={"/makers/" + handle} className="fp26-action">
            Visit business profile
          </Link>
          <MenuActions />
        </div>
      </header>
      <section
        className="my-5 border-b border-border pb-5 print:hidden"
        aria-label="Contact this business"
      >
        <ContactLinks
          links={makerContactLinks(m, m.name, "/makers/" + handle + "/menu")}
          supplierId={m.id}
        />
      </section>
      {!items.length && <p className="mt-6">No published offerings yet.</p>}
      {kinds.map((kind) => (
        <section key={kind} className="mt-8">
          <h2 className="text-2xl font-semibold">{kind}</h2>
          <ul className="mt-3 divide-y divide-border">
            {items
              .filter((i) => i.kind === kind)
              .map((i) => {
                const enquiry = menuEnquiry(m, handle, i);
                return (
                  <li
                    key={i.id}
                    className="flex items-start justify-between gap-4 py-4 break-inside-avoid"
                  >
                    <div className="min-w-0">
                      <h3 className="font-semibold">
                        <Link href={makerItemPath(handle, i.slug)}>
                          {i.name}
                        </Link>
                      </h3>
                      <p className="mt-1 text-sm text-muted-foreground print:text-black">
                        {i.description}
                      </p>
                      {enquiry && (
                        <TrackedContact
                          supplierId={m.id}
                          itemId={i.id}
                          href={enquiry.href}
                          aria-label={enquiry.label + " · " + i.name}
                          className="mt-2 inline-flex min-h-11 items-center rounded-full border border-border px-4 text-sm font-semibold print:hidden"
                          rel="noopener noreferrer nofollow"
                        >
                          {enquiry.label}
                        </TrackedContact>
                      )}
                    </div>
                    <p className="shrink-0 font-semibold">
                      {i.price === null ? "Enquire" : formatMakerPrice(i.price)}
                    </p>
                  </li>
                );
              })}
          </ul>
        </section>
      ))}
      <p className="mt-6 text-sm text-muted-foreground print:text-black">
        Prices and availability are business-published and may change. Contact
        the business directly. Up to 250 published offerings.
      </p>
    </div>
  );
}
