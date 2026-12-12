"use client";
import { trackAcquisition } from "@/lib/acquisitionAnalytics";
export default function PriceDownload({ commodity }: { commodity?: string }) {
  const href =
    "/food-prices/data.csv" +
    (commodity ? "?commodity=" + encodeURIComponent(commodity) : "");
  return (
    <a
      className="fp26-textlink"
      href={href}
      download
      onClick={() => trackAcquisition("price_csv_click")}
    >
      Download{" "}
      {commodity
        ? commodity + " observations"
        : "up to 200 recent observations"}{" "}
      (CSV)
    </a>
  );
}
