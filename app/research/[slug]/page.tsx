import Link from "next/link";
import { notFound } from "next/navigation";
import { reports, editions, languages, pathFor } from "@/lib/research";
import { pageMetadata, serializeJsonLd } from "@/lib/seo";
import { editorialArticle } from "@/lib/editorialSearch";
type Props = { params: Promise<{ slug: string }> };
const get = async ({ params }: Props) => {
  const { slug } = await params;
  return reports.find((r) => r.slug === slug) ?? notFound();
};
export async function generateMetadata(p: Props) {
  const r = await get(p);
  const m = pageMetadata({
    title: r.en.title,
    description: r.en.summary,
    type: "article",
    path: pathFor(r),
  });
  return { ...m, alternates: { ...m.alternates, languages: languages(r) } };
}
export default async function Report(p: Props) {
  const r = await get(p),
    t = r.en;
  const article = editorialArticle({
    path: pathFor(r),
    title: t.title,
    summary: t.summary,
    additionalSourceUrls: r.sources,
  });
  return (
    <main className="fp26-shell">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(article) }}
      />
      <header className="fp26-article-title">
        <Link href="/research">Research</Link>
        <h1>{t.title}</h1>
        <p className="fp26-deck">{t.summary}</p>
      </header>
      <article className="fp26-reading">
        {editions(r)
          .filter((v) => v.locale !== "en")
          .map((v) => (
            <a className="mr-3" key={v.lang} hrefLang={v.lang} href={v.path}>
              {v.locale === "si" ? "සිංහල" : "தமிழ்"}
            </a>
          ))}
        <p>
          Observed {r.start} – {r.end} · Reviewed {t.reviewed}
        </p>
        <p className="whitespace-pre-line">{t.analysis}</p>
        <h2>Method</h2>
        <p>{t.method}</p>
        <h2>Limitations</h2>
        <p>{t.limitations}</p>
        <h2>Sources</h2>
        {r.sources.map((s) => (
          <p key={s}>
            <a href={s}>{s}</a>
          </p>
        ))}
        {r.dataset && (
          <p>
            <a href={r.dataset}>Download dataset</a>
          </p>
        )}
        {r.chart && (
          <p>
            <a href={r.chart}>Download chart</a>
          </p>
        )}
      </article>
    </main>
  );
}
