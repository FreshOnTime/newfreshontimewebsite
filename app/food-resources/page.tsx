import prisma from "@/lib/prisma";
import { publishedContentWhere } from "@/lib/discoveryContent";
import Link from "next/link";
import { pageMetadata } from "@/lib/seo";
import { publishedPrices } from "@/lib/marketPriceQueries";
import {
  formatEventDate,
  getUpcomingEvents,
  contentPath,
} from "@/lib/discoveryContent";
import type { Unit } from "@/lib/foodMath";
import Worksheet from "./Worksheet";
export const dynamic = "force-dynamic";
const description =
  "Compare pack sizes, estimate household groceries, cost a recipe and calculate a selling price in Sri Lankan rupees. All results are estimates.";
export const metadata = pageMetadata({
  title: "Sri Lanka grocery budget and recipe cost calculators",
  description,
  path: "/food-resources",
});
export default async function Resources() {
  const [data, events, archive] = await Promise.all([
    publishedPrices(),
    getUpcomingEvents(),
    prisma.discoveryContent.findMany({
      where: {
        ...publishedContentWhere,
        kind: "event",
        startsAt: { not: null },
        endsAt: { lt: new Date() },
      },
      select: { startsAt: true, slug: true, title: true },
      orderBy: { endsAt: "desc" },
      take: 24,
    }),
  ]);
  const prices = data
    .filter((r) => ["kg", "g", "l", "ml", "each"].includes(r.unit))
    .map((r) => ({
      label: [
        r.commodity,
        r.variety,
        r.market,
        r.basis,
        r.report.provider,
        r.observedOn.toISOString().slice(0, 10),
        r.priceLkr + " LKR/" + r.unit,
      ].join(" · "),
      unit: r.unit as Unit,
      cost: r.priceLkr.toFixed(2),
    }));
  return (
    <div className="fp26-shell">
      <header className="fp26-article-title">
        <Link href="/guides/food-prices-sri-lanka">Food price guide</Link>
        <h1>Plan your food costs</h1>
        <p className="fp26-deck">{description}</p>
      </header>
      <div className="fp26-reading">
        <Worksheet prices={prices} />
        <Link href="/food-prices">Check dated price sources</Link>
        {" · "}
        <Link href="/research">Read FreshPick research</Link>
        <h2>Upcoming food calendar</h2>
        {events.length ? (
          events.map((e) => (
            <p key={e.slug}>
              {formatEventDate(e.startsAt!)} ·{" "}
              <Link href={contentPath(e.kind, e.slug)}>{e.title}</Link> ·{" "}
              <a href={e.sourceUrl}>Source</a>
            </p>
          ))
        ) : (
          <p>No upcoming events have been published.</p>
        )}
        {archive.length > 0 && (
          <section>
            <h2>Past food events</h2>
            {archive.map((e) => (
              <p key={e.slug}>
                {formatEventDate(e.startsAt!)} ·{" "}
                <Link href={contentPath("event", e.slug)}>{e.title}</Link>
              </p>
            ))}
          </section>
        )}
      </div>
    </div>
  );
}
