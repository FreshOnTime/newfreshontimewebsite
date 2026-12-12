import Link from "next/link";
import { reports, pathFor } from "@/lib/research";
import { pageMetadata } from "@/lib/seo";
export const metadata = {
  ...pageMetadata({
    path: "/research",
    title: "FreshPick food research in Sri Lanka",
    description:
      "Read reviewed food research with dated observations, primary sources, methods and limitations.",
  }),
  ...(!reports.length ? { robots: { index: false, follow: true } } : {}),
};
export default function Research() {
  return (
    <main className="fp26-shell">
      <header className="fp26-article-title">
        <Link href="/food-resources">Food resources</Link>
        <h1>Food research in Sri Lanka</h1>
      </header>
      <div className="fp26-reading">
        {!reports.length && (
          <p>No reports have completed editorial review yet.</p>
        )}
        {reports.map((r) => (
          <article key={r.slug}>
            <h2>
              <Link href={pathFor(r)}>{r.en.title}</Link>
            </h2>
            <p>{r.en.summary}</p>
            <p>
              {r.start} – {r.end}
            </p>
          </article>
        ))}
        <Link href="/food-prices/methodology">How market comparisons work</Link>
      </div>
    </main>
  );
}
