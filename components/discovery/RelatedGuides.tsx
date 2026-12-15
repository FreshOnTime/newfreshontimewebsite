import Link from 'next/link';
import prisma from '@/lib/prisma';
import { publishedContentWhere, contentPath } from '@/lib/discoveryContent';
import { readingSuggestions } from '@/lib/foodGuide';

export default async function RelatedGuides({ slug }: { slug: string }) {
  const candidates = readingSuggestions(slug);
  if (!candidates.length) return null;
  const rows = await prisma.discoveryContent
    .findMany({
      where: { ...publishedContentWhere, kind: 'guide', slug: { in: candidates } },
      select: { slug: true, title: true, summary: true },
    })
    .catch((error) => {
      console.error('Related guides unavailable', error);
      return [];
    });
  const ordered = rows.sort((a, b) => candidates.indexOf(a.slug) - candidates.indexOf(b.slug)).slice(0, 3);
  if (!ordered.length) return null;
  return (
    <section className="fp26-guide-section" aria-labelledby="more-guides">
      <h2 className="font-heading text-3xl" id="more-guides">
        Related food guides
      </h2>
      <div className="mt-4 grid gap-4 md:grid-cols-3">
        {ordered.map((g) => (
          <article key={g.slug} className="rounded-xl border border-border p-5">
            <h3 className="font-heading text-2xl">
              <Link className="underline underline-offset-4" href={contentPath('guide', g.slug)}>
                {g.title}
              </Link>
            </h3>
            <p className="mt-2 text-sm leading-6">{g.summary}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
