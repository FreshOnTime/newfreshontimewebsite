import BusinessMedia from '@/components/makers/BusinessMedia';
import { readArticleCover } from '@/lib/businessMedia';
import { businessArticleTopics } from '@/lib/businessSpecialties';
import { directoryMetadata } from '@/lib/seo';
import { getPageConfig } from '@/lib/sitePages';
import Link from 'next/link';
import Image from 'next/image';
import { StoryTile, SectionHeading } from '@/components/discovery/Editorial';
import { fieldNotes, notePath } from '@/lib/fieldNotes';
import prisma from '@/lib/prisma';
import { publicMakerWhere } from '@/lib/makers';
export const dynamic = 'force-dynamic';
export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; topic?: string }>;
}) {
  const [c, p] = await Promise.all([getPageConfig('journal'), searchParams]);
  return directoryMetadata('/stories', c.seoTitle, c.seoDescription, { page: p.page, scope: p.topic });
}
const topics = [
  { label: 'All stories', value: '' },
  { label: 'Festive edit', value: 'seasonal' },
  { label: 'Healthy festive edit', value: 'Healthy festive edit' },
  { label: 'Healthy food & wellbeing', value: 'Healthy food & wellbeing' },
  { label: 'Business insights', value: 'Business insights' },
  { label: 'From businesses', value: 'businesses' },
  { label: 'Dining', value: 'Dining guide' },
  { label: 'Buying guides', value: 'Buying guide' },
  { label: 'Gifting', value: 'Gifting guide' },
  { label: 'Kitchen & pantry', value: 'kitchen' },
  ...businessArticleTopics.map((t) => ({ label: t, value: 'business:' + t })),
];
export default async function Stories({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; topic?: string }>;
}) {
  const params = await searchParams;
  const topic = topics.find((t) => t.value === params.topic)?.value || '';
  const businessTopic = businessArticleTopics.find((t) => 'business:' + t === topic);
  const businessOnly = topic === 'businesses' || !!businessTopic;
  const page = topic && !businessOnly ? 1 : Math.max(1, Math.min(10000, Number.parseInt(params.page || '1') || 1));
  const notes = fieldNotes.filter(
    (n) =>
      !businessOnly &&
      (!topic ||
        (topic === 'seasonal' && (!!n.seasonalTopic || n.category === 'Healthy festive edit')) ||
        n.category === topic ||
        (topic === 'kitchen' && ['Baking', 'Pantry notes', 'Growers’ notebook'].includes(n.category))),
  );
  const rows =
    !topic || businessOnly
      ? await prisma.blog
          .findMany({
            where: {
              published: true,
              isDeleted: false,
              supplier: publicMakerWhere,
              ...(businessTopic ? { category: businessTopic } : {}),
            },
            skip: (page - 1) * 20,
            take: 21,
            orderBy: [{ publishedAt: 'desc' }, { id: 'asc' }],
            select: {
              id: true,
              title: true,
              excerpt: true,
              slug: true,
              category: true,
              featuredImage: true,
              supplier: { select: { name: true, makerHandle: true } },
            },
          })
          .catch((error) => {
            console.error('Maker journal unavailable', error);
            return [];
          })
      : [];
  const feature = page === 1 && !topic ? notes.find((note) => note.slug === 'the-bread-window') : undefined;
  const otherNotes = notes.filter((note) => note !== feature);
  const c = await getPageConfig('journal');
  return (
    <div className="fp26-shell pb-12 fp-charcoal-discovery fp-journal-page">
      <header className="grid gap-6 py-6 sm:py-9 lg:grid-cols-2 items-center">
        <div>
          <p className="fp26-label">{c.eyebrow}</p>
          <h1 className="font-heading mt-3 text-4xl sm:text-6xl">{c.title}</h1>
          <p className="mt-3 max-w-xl leading-7">{c.description}</p>
          <p className="mt-4 text-sm">
            Keeping private notes?{' '}
            <Link className="font-semibold underline underline-offset-4" href="/food-passport">
              Open your Food Passport
            </Link>
          </p>
        </div>
        {feature && (
          <Link
            href={notePath(feature)}
            className="relative isolate flex min-h-52 sm:min-h-64 items-end overflow-hidden rounded-2xl bg-fp-charcoal"
          >
            <Image
              src={feature.image}
              alt={feature.alt}
              fill
              priority
              sizes="(max-width:1023px) 100vw, 47vw"
              className="object-cover -z-20"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/45 to-transparent -z-10" />
            <div className="p-5 sm:p-7 text-white">
              <p className="text-sm font-semibold">Featured story · {feature.category}</p>
              <h2 className="font-heading text-3xl mt-1 underline underline-offset-4 decoration-1">
                {feature.title}
              </h2>
              <p className="mt-2 text-sm">{feature.excerpt}</p>
            </div>
          </Link>
        )}
      </header>
      <div className="fp-journal-topics">
        <nav className="fp26-topicnav" aria-label="Journal topics">
          {topics
            .filter((t) => !t.value.startsWith('business:'))
            .map((t) => (
              <Link
                key={t.value}
                aria-current={topic === t.value ? 'page' : undefined}
                href={t.value ? '/stories?topic=' + encodeURIComponent(t.value) : '/stories'}
                scroll={false}
              >
                {t.label}
              </Link>
            ))}
        </nav>
        <details key={topic} open={!!businessTopic || undefined}>
          <summary>More business topics{businessTopic ? ' · ' + businessTopic : ''}</summary>
          <nav className="fp26-topicnav" aria-label="Business article topics">
            {topics
              .filter((t) => t.value.startsWith('business:'))
              .map((t) => (
                <Link
                  key={t.value}
                  aria-current={topic === t.value ? 'page' : undefined}
                  href={'/stories?topic=' + encodeURIComponent(t.value)}
                  scroll={false}
                >
                  {t.label}
                </Link>
              ))}
          </nav>
        </details>
      </div>
      {page === 1 && otherNotes.length > 0 && (
        <section className="fp26-guide-section" aria-label="Editorial stories">
          <div className={otherNotes.length === 1 ? 'fp26-guide-single' : 'fp26-guidegrid'}>
            {otherNotes.map((note) => (
              <StoryTile key={note.slug} note={note} />
            ))}
          </div>
        </section>
      )}
      {rows.length > 0 && (
        <section className="fp26-guide-section">
          <SectionHeading title="From restaurants & food businesses" />
          <div className="fp26-resultgrid">
            {rows.slice(0, 20).map((row) => (
              <article className="fp26-index" key={row.id}>
                {readArticleCover(row.featuredImage) && (
                  <BusinessMedia
                    src={readArticleCover(row.featuredImage)?.url}
                    alt={readArticleCover(row.featuredImage)?.alt || ''}
                    className="fp-story-thumbnail"
                  />
                )}
                <p className="fp26-label">
                  {row.supplier?.name}
                  {row.category ? ' · ' + row.category : ''}
                </p>
                <h3>
                  <Link href={`/makers/${row.supplier?.makerHandle}/stories/${row.slug}`}>{row.title}</Link>
                </h3>
                <p>{row.excerpt}</p>
              </article>
            ))}
          </div>
        </section>
      )}
      {(!topic || businessOnly) && (page > 1 || rows.length > 20) && (
        <nav aria-label="Story pages" className="fp26-pagination">
          {page > 1 && (
            <Link
              href={
                '/stories?' +
                (businessOnly ? 'topic=' + encodeURIComponent(topic) + '&' : '') +
                'page=' +
                (page - 1)
              }
            >
              Previous
            </Link>
          )}
          {rows.length > 20 && (
            <Link
              href={
                '/stories?' +
                (businessOnly ? 'topic=' + encodeURIComponent(topic) + '&' : '') +
                'page=' +
                (page + 1)
              }
            >
              Next
            </Link>
          )}
        </nav>
      )}
      {!businessOnly && notes.length === 0 && rows.length === 0 && (
        <section className="fp26-empty">
          <div>
            <h2>No stories in this topic yet.</h2>
            <p>Try another journal topic.</p>
          </div>
          <Link className="fp26-textlink" href="/stories">
            Read all stories
          </Link>
        </section>
      )}
      {businessOnly && rows.length === 0 && (
        <section className="fp26-empty">
          <div>
            <h2>More business stories are on the way.</h2>
            <p>Explore FreshPick’s editorial guides in the meantime.</p>
          </div>
          <Link href="/stories" className="fp26-textlink">
            Read all stories
          </Link>
        </section>
      )}
      {page === 1 && !topic && (
        <section className="fp26-guide-section" aria-labelledby="journal-resource-title">
          <p className="fp26-label">The FreshPick library</p>
          <h2 id="journal-resource-title" className="font-heading text-3xl">
            Food shopping and business checklists
          </h2>
          <p className="fp26-deck mt-2">
            Free, editable worksheets and practical checklists to use beyond the Journal.
          </p>
          <div className="fp26-resultgrid mt-5">
            {[
              {
                name: 'Compare food prices',
                desc: 'A spreadsheet-ready worksheet for comparing pack sizes, prices and fees.',
                file: 'food-price-comparison.csv',
                type: 'CSV',
              },
              {
                name: 'Plan your hamper purchase',
                desc: 'Check delivery, final prices, contents and seller confirmation.',
                file: 'hamper-buying-checklist.csv',
                type: 'CSV',
              },
              {
                name: 'Set up your food business',
                desc: 'Prepare the essentials for your FreshPick application and profile.',
                file: 'food-business-setup-checklist.txt',
                type: 'TXT',
              },
            ].map((r) => (
              <article key={r.file} className="fp26-index">
                <p className="fp26-label">{r.type} · Free resource</p>
                <h3>{r.name}</h3>
                <p>{r.desc}</p>
                <a href={'/resources/' + r.file} download className="fp26-textlink">
                  Download {r.type}
                </a>
              </article>
            ))}
          </div>
        </section>
      )}
      <section className="fp26-guide-section fp-green-highlight">
        <div>
          <p className="fp26-label">FreshPick for Business</p>
          <h2>Write for the Journal</h2>
          <p>
            Approved food businesses can publish stories about their recipes, ingredients and people through
            Business Studio.
          </p>
        </div>
        <Link className="fp26-action" href="/for-businesses">
          Explore business features
        </Link>
      </section>
      <Link className="fp26-textlink" href="/blog">
        Browse the editorial archive
      </Link>
    </div>
  );
}
