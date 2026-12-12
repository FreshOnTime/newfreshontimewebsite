import { reports, editions, pathFor } from "@/lib/research";
import { xmlText as escape } from "@/lib/editorialSearch";
import { absoluteUrl } from "@/lib/config/site";
// Standalone translated editions keep the English application shell and its caching unchanged.
export async function GET(
  _: Request,
  { params }: { params: Promise<{ slug: string; locale: string }> },
) {
  const { slug, locale } = await params;
  const r = reports.find((v) => v.slug === slug);
  if (!r || (locale !== "si" && locale !== "ta") || !r[locale])
    return new Response(null, { status: 404 });
  const t = r[locale],
    lang = locale + "-LK",
    url = absoluteUrl(pathFor(r, locale));
  const variants = editions(r);
  const labels =
    locale === "si"
      ? ["ක්‍රමවේදය", "සීමාවන්", "මූලාශ්‍ර"]
      : ["முறை", "வரம்புகள்", "ஆதாரங்கள்"];
  return new Response(
    `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escape(t.title)} | FreshPick</title><meta name="description" content="${escape(t.summary)}"><link rel="canonical" href="${escape(url)}"><meta property="og:title" content="${escape(t.title)}"><meta property="og:description" content="${escape(t.summary)}"><meta property="og:url" content="${escape(url)}">${variants.map((v) => `<link rel="alternate" hreflang="${v.lang}" href="${escape(v.url)}">`).join("")}<style>body{font:1.12rem/1.95 system-ui,"Noto Sans Sinhala","Noto Sans Tamil",sans-serif;color:#19271f;background:#f8fbf5;max-width:42rem;padding:2rem 6%;margin:auto;overflow-wrap:anywhere}a{color:#17583c}h1{line-height:1.45}</style></head><body><nav><a href="/research">FreshPick</a> · ${variants
      .filter((v) => v.locale !== locale)
      .map(
        (v) =>
          `<a href="${v.path}" hreflang="${v.lang}">${escape(r[v.locale]!.title)}</a>`,
      )
      .join(
        " · ",
      )}</nav><main><h1>${escape(t.title)}</h1><p>${escape(t.summary)}</p><time>${r.start}</time> – <time>${r.end}</time><p>${escape(t.analysis)}</p><h2>${labels[0]}</h2><p>${escape(t.method)}</p><h2>${labels[1]}</h2><p>${escape(t.limitations)}</p><h2>${labels[2]}</h2>${[
      ...r.sources,
      r.chart,
      r.dataset,
    ]
      .filter(Boolean)
      .map((s) => `<p><a href="${escape(s!)}">${escape(s!)}</a></p>`)
      .join("")}</main></body></html>`,
    {
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Content-Language": lang,
      },
    },
  );
}
