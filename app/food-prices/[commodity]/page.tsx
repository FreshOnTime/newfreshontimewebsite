import { cache } from "react";
import { notFound } from "next/navigation";
import Link from "next/link";
import { pageMetadata } from "@/lib/seo";
import { pricePath } from "@/lib/foodMath";
import { publishedPrices } from "@/lib/marketPriceQueries";
import { seriesKey, dateOnly } from "@/lib/marketPrices";
import Trend from "../Trend";
type Props = { params: Promise<{ commodity: string }> };
const load = cache(async (slug: string) => {
  const name = slug.replace(/-/g, " "),
    path = pricePath(name);
  if (!path || path !== "/food-prices/" + slug) notFound();
  const rows = await publishedPrices(200, name);
  if (!rows.length) notFound();
  return { name, path, rows };
});
export async function generateMetadata({ params }: Props) {
  const { name, path, rows } = await load((await params).commodity);
  return {
    ...pageMetadata({
      path,
      title: name + " prices in Sri Lanka",
      description:
        "Review dated " +
        name +
        " observations by variety, unit, market and price basis with official sources.",
    }),
    ...(rows.length < 2 ? { robots: { index: false, follow: true } } : {}),
  };
}
export default async function Page({ params }: Props) {
  const { rows, name } = await load((await params).commodity);
  const groups = new Map<string, typeof rows>();
  for (const r of rows) {
    const key = seriesKey(r) + r.report.provider;
    const group = groups.get(key) ?? [];
    if (!group.some((p) => +p.observedOn === +r.observedOn)) group.push(r);
    groups.set(key, group);
  }
  return (
    <main className="fp26-shell">
      <header className="fp26-article-title">
        <Link href="/food-prices">Food prices</Link>
        <h1 className="capitalize">{name} prices</h1>
      </header>
      <div className="fp26-reading">
        <p>
          Historical observations from the latest 200 rows. Each chart uses its
          own maximum. Missing dates are excluded.
        </p>
        {[...groups].map(([key, g]) => {
          const r = g[0];
          return (
            <section key={key}>
              <h2>
                {[r.market, r.variety, r.basis, r.unit, r.report.provider].join(
                  " · ",
                )}
              </h2>
              {Date.now() - +r.observedOn > 31 * 86400000 && (
                <p>Older than 31 days</p>
              )}
              <Trend
                points={g.map((p) => ({
                  date: dateOnly(p.observedOn),
                  value: Number(p.priceLkr),
                  url: p.report.sourceUrl,
                }))}
              />
            </section>
          );
        })}
        <p>
          <a
            href={"/food-prices/data.csv?commodity=" + encodeURIComponent(name)}
          >
            Download {name} observations
          </a>{" "}
          · <Link href="/food-prices/methodology">Methodology</Link> ·{" "}
          <Link href="/food-resources">Estimate grocery costs</Link>
        </p>
      </div>
    </main>
  );
}
