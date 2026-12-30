import { EditorialHeader } from '@/components/discovery/Editorial';
import { publishedPrices } from "@/lib/marketPriceQueries";
import { pageMetadata } from "@/lib/seo";
import Link from "next/link";
export const dynamic = "force-dynamic";
export const metadata = {
  ...pageMetadata({
    path: "/food-prices/markets",
    title: "Sri Lankan market observations",
    description:
      "Browse source reports by market for the most recent reviewed food price records.",
  }),
  robots: { index: false, follow: true },
};
export default async function Markets() {
  const rows = await publishedPrices();
  return (
    <div className="fp26-shell">
      <EditorialHeader eyebrow={<Link href="/food-prices">Food prices</Link>} title="Markets in the latest 200 observations"/>
      <div className="fp26-reading">
        {!rows.length && <p>No reviewed markets yet. <Link className="underline" href="/food-prices/methodology">See how observations are reviewed</Link> or <Link className="underline" href="/explore/produce">browse fresh produce sellers</Link>.</p>}
        {[...new Set(rows.map((r) => r.market))].sort().map((m) => (
          <section key={m}>
            <h2>{m}</h2>
            {rows
              .filter((r) => r.market === m)
              .map((r, i) => (
                <p key={i}>
                  <a href={r.report.sourceUrl}>
                    {r.observedOn.toISOString().slice(0, 10)}
                  </a>{" "}
                  · {r.commodity} · {r.variety} · {r.basis} · LKR{" "}
                  {r.priceLkr.toFixed(2)}/{r.unit}
                </p>
              ))}
          </section>
        ))}
      </div>
    </div>
  );
}
