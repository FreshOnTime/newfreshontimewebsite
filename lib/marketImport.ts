import Papa from "papaparse";
export const columns =
  "observedOn,commodity,variety,market,basis,unit,priceLkr";
export function parseSheet(csv: string) {
  if (csv.length > 500000) throw Error("Split files over 500,000 characters.");
  const { data, errors } = Papa.parse<string[]>(csv, {
    delimiter: ",",
    skipEmptyLines: "greedy",
  });
  const header = columns.split(",");
  if (
    errors.length ||
    data.shift()?.join(",") !== columns ||
    !data.length ||
    data.length > 1000
  )
    throw Error("Use the exact header and 1–1000 CSV rows.");
  return data.map((cells, i) => {
    if (cells.length !== header.length || cells.some((v) => !v.trim()))
      throw Error("Check row " + (i + 2));
    return Object.fromEntries(header.map((k, j) => [k, cells[j].trim()]));
  });
}
export const indexes = {
  CBSL: "https://www.cbsl.gov.lk/statistics/economic-indicators/price-report",
  HARTI: "https://www.harti.gov.lk/weekly-price.php",
  DCS: "https://www.statistics.gov.lk/InflationAndPrices/StaticalInformation/RetailPrices",
};

import type { PriceReportInput } from "./marketPrices";
// A triage prompt, never an automatic rejection or a correction.
export function reviewFlags(rows: PriceReportInput["observations"]) {
  const last = new Map<string, number>(),
    warnings: string[] = [];
  for (const r of [...rows].sort((a, b) =>
    a.observedOn.localeCompare(b.observedOn),
  )) {
    const key = JSON.stringify([
      r.commodity,
      r.market,
      r.variety,
      r.basis,
      r.unit,
    ]);
    const previous = last.get(key),
      current = Number(r.priceLkr);
    if (previous && Math.abs(current / previous - 1) >= 0.5)
      warnings.push(
        [
          r.observedOn.slice(0, 10),
          r.commodity,
          r.variety,
          r.market,
          r.unit,
          r.basis,
        ].join(" · "),
      );
    last.set(key, current);
  }
  return warnings;
}
