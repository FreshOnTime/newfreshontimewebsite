import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { names } from '@/lib/foodDiscovery';
import { guideDescription, guidePath, guideTitle, mealReading, mealSlugs } from '@/lib/foodGuide';
import { publishedContentWhere } from '@/lib/discoveryContent';
import prisma from '@/lib/prisma';
import { serializeJsonLd } from '@/lib/seo';
import { collectionJsonLd } from '@/lib/searchDiscovery';

export default async function MealGuide() {
  const rows = await prisma.discoveryContent
    .findMany({
      where: {
        ...publishedContentWhere,
        OR: (['dish', 'guide'] as const).map((kind) => ({ kind, slug: { in: mealSlugs(kind) } })),
      },
      select: { slug: true, kind: true, title: true },
    })
    .catch((error) => {
      console.error('Food guide links unavailable', error);
      return [];
    });
  const meals = mealReading(rows);
  const links = meals.flatMap((m) => [...m.dishes, ...m.guides]);
  return (
    <section aria-labelledby="meal-guide">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd(collectionJsonLd(guidePath, guideTitle, guideDescription, links)),
        }}
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="meal-guide" className="font-heading text-4xl">
          What to eat in Sri Lanka
        </h2>
        <Link href="/food-atlas" className="fp26-textlink">
          Browse the Food Atlas <ArrowUpRight size={16} aria-hidden />
        </Link>
      </div>
      <div className="mt-5 grid gap-4 lg:grid-cols-3">
        {meals.map((meal) => (
          <article key={meal.title} className="flex flex-col rounded-2xl border border-border p-5 sm:p-6">
            <p className="fp26-label">{meal.title}</p>
            <h3 className="my-3 font-heading text-3xl">{meal.question}</h3>
            <p className="leading-7">{meal.answer}</p>
            {meal.dishes.length > 0 && (
              <ul className="my-5 space-y-3 rounded-xl bg-[#e7efdb] p-4 text-[#163929]">
                {meal.dishes.map((dish) => (
                  <li key={dish.slug}>
                    <Link className="block underline font-semibold underline-offset-4" href={dish.path}>
                      {dish.name}
                    </Link>
                    {names[dish.slug] && (
                      <span className="mt-1 block text-sm leading-6">
                        <span lang="si">{names[dish.slug][0]}</span> · <span lang="ta">{names[dish.slug][1]}</span>
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-auto">
              {meal.guides.map((guide) => (
                <Link
                  key={guide.path}
                  className="flex min-h-11 items-center justify-between gap-3 border-t border-border py-3 text-sm font-semibold hover:underline"
                  href={guide.path}
                >
                  {guide.name}
                  <ArrowUpRight className="shrink-0" size={17} aria-hidden />
                </Link>
              ))}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
