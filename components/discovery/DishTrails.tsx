'use client';
import Link from 'next/link';
import { atlasHref, foodTrails, type DishChoice } from '@/lib/foodDiscovery';
import { trackAcquisition } from '@/lib/acquisitionAnalytics';
import { dishShortName } from '@/lib/dishPhotography';
import { usePassport } from './FoodPassport';

export default function DishTrails({ dishes }: { dishes: DishChoice[] }) {
  const { entries, ready } = usePassport();
  const tried = new Set(entries.map((e) => e.href));
  const trails = foodTrails(dishes);
  if (!trails.length) return null;
  return (
    <section>
      <h2 className="font-heading text-3xl mb-2">More dishes to try</h2>
      {trails.map(({ id, labels, dishes: stops }) => {
        const count = stops.filter((d) => tried.has(atlasHref(d.slug))).length;
        return (
          <details key={id} id={id} className="border-b border-border scroll-mt-32">
            <summary className="cursor-pointer py-3 font-semibold">
              {labels[0]}{' '}
              <span className="float-right text-sm">
                {ready ? (count === stops.length ? '✓ Complete' : count + ' / ' + stops.length) : '…'}
              </span>
            </summary>
            <ul className="flex flex-wrap gap-2 pb-3">
              {stops.map((d) => (
                <li key={d.slug}>
                  <Link
                    onClick={() => trackAcquisition('trail_open')}
                    className="inline-flex items-center rounded-full border border-border px-3 min-h-11 text-sm"
                    href={atlasHref(d.slug)}
                  >
                    {tried.has(atlasHref(d.slug)) ? '✓ ' : ''}
                    {dishShortName(d.name)}
                  </Link>
                </li>
              ))}
            </ul>
          </details>
        );
      })}
    </section>
  );
}
