import { EditorialHeader } from '@/components/discovery/Editorial';
import Link from "next/link";
import { pageMetadata } from "@/lib/seo";
export const metadata = pageMetadata({
  path: "/food-prices/methodology",
  title: "How FreshPick compares food prices",
  description:
    "How dated market observations enter FreshPick, how changes are calculated and when a comparison is withheld.",
});
export default function Method() {
  return (
    <div className="fp26-shell">
      <EditorialHeader eyebrow={<Link href="/food-prices">Food prices</Link>} title="How are food prices compared?"/>
      <div className="fp26-reading">
        <p>
          Compare only the same commodity, variety, market, unit, retail or
          wholesale basis and reporting agency. The observation date is when the
          price was recorded. The publication date can be later. A national
          average cannot be inferred from these records.
        </p>
        <h2>How is a change calculated?</h2>
        <p>
          We divide the latest price by the price exactly 7 or 30 days earlier,
          subtract one and multiply by 100. The comparison is unavailable if
          that date is missing from the latest 200 commodity records. Where
          reports overlap we prefer the latest report date. Charts flag series
          older than 31 days.
        </p>
        <h2>How are corrections handled?</h2>
        <p>
          Editors check transcriptions against the linked report before release.
          Withdrawing a report removes it from tables and exports. When
          reporting a discrepancy include the date, variety, market and original
          source.
        </p>
        <Link href="/editorial-policy">Editorial policy and corrections</Link>
      </div>
    </div>
  );
}
