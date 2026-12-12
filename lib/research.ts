import { z } from "zod";
import { absoluteUrl } from "./config/site";
const day = z
  .string()
  .date()
  .refine((s) => s <= new Date().toISOString().slice(0, 10));
const copy = z.object({
  title: z.string().trim().min(6),
  summary: z.string().trim().min(40),
  analysis: z.string().trim().min(200),
  method: z.string().trim().min(30),
  limitations: z.string().trim().min(20),
  reviewed: day,
  approved: z.literal(true),
});
const source = z
  .string()
  .url()
  .refine(
    (u) =>
      u.startsWith("https://") && !new URL(u).username && !new URL(u).password,
  );
export const reportSchema = z
  .object({
    slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
    start: day,
    end: day,
    sources: z.array(source).nonempty(),
    en: copy,
    si: copy.optional(),
    ta: copy.optional(),
    dataset: source.optional(),
    chart: source.optional(),
  })
  .refine(
    (r) =>
      r.start <= r.end &&
      r.end <= r.en.reviewed &&
      (!r.si || r.si.reviewed >= r.en.reviewed) &&
      (!r.ta || r.ta.reviewed >= r.en.reviewed),
  );
export type Report = z.infer<typeof reportSchema>;
export const locales = ["en", "si", "ta"] as const;
export type Locale = (typeof locales)[number];
export function pathFor(r: Report, l: Locale = "en") {
  return "/research/" + r.slug + (l === "en" ? "" : "/" + l);
}
export function editions(r: Report) {
  return locales
    .filter((l) => r[l])
    .map((l) => ({
      locale: l,
      lang: l + "-LK",
      path: pathFor(r, l),
      url: absoluteUrl(pathFor(r, l)),
    }));
}
export const languages = (r: Report) =>
  Object.fromEntries(editions(r).map((v) => [v.lang, v.url]));
// Only approved editions belong in this registry. Keep working drafts outside public bundles.
const publications: unknown[] = [];
export const reports = z
  .array(reportSchema)
  .refine((rows) => new Set(rows.map((r) => r.slug)).size === rows.length)
  .parse(publications);
