import DishTrails from '@/components/discovery/DishTrails';
import PassportSync from '@/components/discovery/PassportSync';
import { publishedDishChoices } from '@/lib/discoveryContent';
import Link from 'next/link';
import { privateMetadata } from '@/lib/seo';
import { PassportList } from '@/components/discovery/FoodPassport';
export const dynamic = 'force-dynamic';
export const metadata = { ...privateMetadata, title: 'Your Food Passport' };
export default async function Page() {
  return (
    <div className="fp26-shell py-8 space-y-6">
      <header className="rounded-3xl bg-[#191c19] p-6 text-[#f5f8f0] sm:p-10">
        <p className="text-sm font-semibold text-[#a9db76]">Your FreshPick</p>
        <h1 className="mt-3 font-heading text-4xl sm:text-6xl">Food Passport</h1>
        <p className="mt-4 text-[#c7d3c2]">
          Keep a tasting journal of dishes and places you’ve tried. Stamps and notes stay in this browser unless
          you choose to sync them.
        </p>
      </header>
      <PassportSync />
      <DishTrails dishes={await publishedDishChoices().catch(() => [])} />
      <h2 className="font-serif text-3xl">Your stamps</h2>
      <PassportList />
      <Link href="/saved" className="underline">
        See saved picks to try next
      </Link>
      <Link href="/food-atlas" className="ml-4 underline">
        Explore dishes
      </Link>
    </div>
  );
}
