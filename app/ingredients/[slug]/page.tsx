import { cache } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  getContent,
  contentPath,
  publishedContentWhere,
} from "@/lib/discoveryContent";
import prisma from "@/lib/prisma";
import { pageMetadata, serializeJsonLd } from "@/lib/seo";
import { absoluteUrl } from "@/lib/config/site";
import { publishedPrices } from "@/lib/marketPriceQueries";
import { pricePath } from "@/lib/foodMath";
export const dynamic = "force-dynamic";
type Props = { params: Promise<{ slug: string }> };
const load = cache(
  async (slug: string) => (await getContent("ingredient", slug)) ?? notFound(),
);
export async function generateMetadata({ params }: Props) {
  const i = await load((await params).slug);
  return pageMetadata({
    title: i.title + " in Sri Lankan cooking",
    description: i.summary,
    path: contentPath(i.kind, i.slug),
  });
}
export default async function Profile({ params }: Props) {
  const i = await load((await params).slug);
  const term = i.searchTerm.toLowerCase();
  const [dishes, prices] = await Promise.all([
    prisma.discoveryContent.findMany({
      where: {
        ...publishedContentWhere,
        kind: "dish",
        slug: { in: i.relatedDishes },
      },
      select: { title: true, slug: true },
      orderBy: { title: "asc" },
    }),
    term ? publishedPrices(1, term) : [],
  ]);
  const path = pricePath(term);
  const schema = {
    "@context": "https://schema.org",
    "@type": "DefinedTerm",
    name: i.title,
    description: i.summary,
    alternateName: i.aliases,
    url: absoluteUrl(contentPath(i.kind, i.slug)),
    inDefinedTermSet: absoluteUrl("/ingredients"),
  };
  return (
    <main className="fp26-shell">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(schema) }}
      />
      <header className="fp26-article-title">
        <Link href="/ingredients">Ingredients</Link>
        <h1>{i.title}</h1>
        <p className="fp26-deck">{i.summary}</p>
      </header>
      <article className="fp26-reading">
        {i.aliases.length > 0 && <p>Also known as {i.aliases.join(" · ")}</p>}
        <h2>How is {i.title} used?</h2>
        <p className="whitespace-pre-line">{i.body}</p>
        <h2>Preparation</h2>
        <ul>
          {i.variations.map((v) => (
            <li key={v}>{v}</li>
          ))}
        </ul>
        {dishes.length > 0 && (
          <>
            <h2>Related dishes</h2>
            {dishes.map((d) => (
              <p key={d.slug}>
                <Link href={contentPath("dish", d.slug)}>{d.title}</Link>
              </p>
            ))}
          </>
        )}
        {path && prices.length > 0 && (
          <Link href={path}>See dated {term} prices</Link>
        )}
        <p>
          Source · <a href={i.sourceUrl}>{i.sourceName}</a>
        </p>
        <p>Updated {i.updatedAt.toISOString().slice(0, 10)}</p>
      </article>
    </main>
  );
}
