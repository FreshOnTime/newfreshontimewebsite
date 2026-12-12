import Papa from "papaparse";
import { z } from "zod";
const metric = z
  .string()
  .trim()
  .regex(/^\d+$/)
  .transform(Number)
  .pipe(z.number().int().safe());
const row = z
  .object({
    query: z.string().trim().min(1),
    page: z
      .string()
      .url()
      .refine((s) => new URL(s).origin === "https://www.freshpick.lk"),
    clicks: metric,
    impressions: metric,
  })
  .refine((r) => r.clicks <= r.impressions);
export function performanceRows(input: string) {
  const parsed = Papa.parse(input, {
    header: true,
    skipEmptyLines: true,
    delimiter: ",",
    transformHeader: (s) => s.trim().toLowerCase(),
  });
  const rows = z.array(row).min(1).max(10000).safeParse(parsed.data);
  if (!rows.success || parsed.errors.length)
    throw Error(
      "Use query,page,clicks,impressions with canonical URLs and integer counts.",
    );
  const totals = new Map<string, z.infer<typeof row>>();
  for (const item of rows.data) {
    const key = JSON.stringify([item.query, item.page]),
      prev = totals.get(key);
    totals.set(key, {
      ...item,
      clicks: item.clicks + (prev?.clicks ?? 0),
      impressions: item.impressions + (prev?.impressions ?? 0),
    });
  }
  return [...totals.values()].sort((a, b) => b.impressions - a.impressions);
}
