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
