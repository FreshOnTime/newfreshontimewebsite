const factors = { kg: 1000, g: 1, l: 1000, ml: 1, each: 1 };
export type Unit = keyof typeof factors;
export function perUnit(cost: number, size: number, unit: Unit) {
  const base =
    unit === "each" ? "each" : unit === "kg" || unit === "g" ? "kg" : "l";
  if (!Number.isFinite(cost) || cost < 0 || !(size > 0)) return null;
  return { base, value: (cost * factors[base]) / (size * factors[unit]) };
}
export function sellingPrice(cost: number, margin: number) {
  return margin >= 0 && margin < 100 && cost >= 0
    ? cost / (1 - margin / 100)
    : null;
}
export function pricePath(name: string) {
  const slug = name.replace(/ /g, "-");
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) &&
    !["markets", "methodology"].includes(slug) &&
    !name.includes("-")
    ? "/food-prices/" + slug
    : null;
}
export function change(
  points: { date: string; value: number }[],
  days: number,
) {
  const latest = points[0];
  if (!latest) return null;
  const prev = points.find(
    (p) => Date.parse(latest.date) - Date.parse(p.date) === days * 86400000,
  );
  return prev && prev.value > 0
    ? ((latest.value / prev.value - 1) * 100).toFixed(2) + "%"
    : null;
}
