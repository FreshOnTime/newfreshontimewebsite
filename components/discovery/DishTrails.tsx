'use client';
import Link from 'next/link';
import { atlasHref, foodTrails, type DishChoice } from '@/lib/foodDiscovery';
import { trackAcquisition } from '@/lib/acquisitionAnalytics';
import { dishShortName } from '@/lib/dishPhotography';
import { usePassport } from './FoodPassport';

export default function DishTrails({ dishes }: { dishes: DishChoice[] }) {
  const { entries, ready } = usePassport();
  const tried = new Set(entries.map((e) => e.href));
  return (
    <section className="space-y-4">
      <h2 className="font-serif text-3xl">Choose a food trail</h2>
      <p>
        Open a dish and mark it as tried to add a stamp. Or{' '}
        <Link className="underline" href="/food-map/colombo-breakfast-trail#trail-map">
          follow the Colombo breakfast map
        </Link>
        .
      </p>
      <div className="grid gap-3 md:grid-cols-2">
        {foodTrails(dishes).map(({ id, labels, dishes: stops }) => {
          const remaining = stops.filter((d) => !tried.has(atlasHref(d.slug)));
          return (
            <article key={id} id={id} className="rounded-2xl bg-[#e7efdb] p-5 text-[#163929]">
              <div className="flex justify-between gap-2">
                <h3 className="font-semibold">{labels[0]}</h3>
                <span>
                  {ready
                    ? remaining.length
                      ? stops.length - remaining.length + ' / ' + stops.length
                      : '✓ Complete'
                    : '…'}
                </span>
              </div>
              <ol className="my-3 flex flex-wrap gap-2">
                {stops.map((d) => (
                  <li key={d.slug}>
                    <Link
                      onClick={() => trackAcquisition('trail_open')}
                      className={
                        'inline-flex items-center rounded-full px-3 min-h-11 text-sm ' +
                        (tried.has(atlasHref(d.slug)) ? 'bg-[#163929] text-white' : 'bg-white')
                      }
                      href={atlasHref(d.slug)}
                    >
                      {tried.has(atlasHref(d.slug)) ? '✓ ' : ''}
                      {dishShortName(d.name)}
                    </Link>
                  </li>
                ))}
              </ol>
              {ready && remaining.length > 0 && (
                <Link
                  className="inline-flex items-center min-h-11 underline"
                  onClick={() => trackAcquisition('trail_open')}
                  href={atlasHref(remaining[0].slug)}
                >
                  Next up · {dishShortName(remaining[0].name)}
                </Link>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}
