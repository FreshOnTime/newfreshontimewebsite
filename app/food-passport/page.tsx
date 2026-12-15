import DishTrails from '@/components/discovery/DishTrails';
import PassportSync from '@/components/discovery/PassportSync';
import { publishedDishChoices } from '@/lib/discoveryContent';
import Link from 'next/link';
import { Bookmark, MapPinned, ArrowUpRight } from 'lucide-react';
import { privateMetadata } from '@/lib/seo';
import { breakfastTrailPath } from '@/lib/breakfastTrail';
import { PassportList } from '@/components/discovery/FoodPassport';
import styles from './passport.module.css';

export const dynamic = 'force-dynamic';
export const metadata = { ...privateMetadata, title: 'Your Food Passport' };
export default async function Page() {
  const dishes = await publishedDishChoices().catch(() => []);
  return (
    <div className="fp26-shell py-6 sm:py-10">
      <div className={styles.book}>
        <header className={styles.cover}>
          <p className="flex items-center gap-2 font-semibold text-sm tracking-widest uppercase">
            FreshPick · Sri Lanka
          </p>
          <h1 className="font-heading mt-3">Food Passport</h1>
          <p className="mt-3 sm:text-lg">Your private record of what you ate and where.</p>
          <p className="mt-3">
            Tap <strong>Mark as tried</strong> to add a stamp. Add a note for next time.
          </p>
          <p className="text-sm mt-4">No account or subscription needed.</p>
          <div className="mt-3 border-t border-white/25 pt-1 sm:mt-6 sm:pt-3">
            <Link className="inline-flex min-h-11 items-center gap-2 underline" href="/saved">
              <Bookmark size={16} />
              Trying it later? Use Saved Picks
            </Link>
          </div>
        </header>
        <div className={styles.paper}>
          <PassportList dishes={dishes} />
          <Link href="/food-atlas" className="inline-flex items-center gap-2 font-semibold min-h-11 underline">
            Explore all dishes <ArrowUpRight size={16} />
          </Link>
          <div className="mt-3 border-t border-[#d9d2b9] pt-4 text-sm">
            <PassportSync />
          </div>
        </div>
      </div>
      <div className="mt-8 grid gap-6 md:grid-cols-2 items-start">
        <Link
          href={breakfastTrailPath + '#trail-map'}
          className="group block border border-border rounded-2xl p-5"
        >
          <span className="flex gap-2 items-center text-sm font-semibold">
            <MapPinned size={18} />
            Colombo 7 · 3 stops
          </span>
          <h2 className="font-heading text-3xl mt-3">The Colombo Breakfast Trail</h2>
          <p className="mt-2">Find hoppers by the park, brunch and coffee. Each stop you try earns a stamp.</p>
          <span className="inline-flex items-center gap-2 mt-4 font-semibold underline">
            Open trail map <ArrowUpRight size={16} />
          </span>
        </Link>
        <DishTrails dishes={dishes} />
      </div>
    </div>
  );
}
