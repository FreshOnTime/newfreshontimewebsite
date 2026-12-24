import MealGuide from '@/components/discovery/MealGuide';
import { guideDescription, guideTitle, guidePath } from '@/lib/foodGuide';
import { breakfastTrailPath } from '@/lib/breakfastTrail';
import Link from 'next/link';
import { WeeklyDiscoveryLinks } from '@/components/discovery/WeeklyDiscovery';
import {
  ArrowUpRight,
  Compass,
  MapPin,
  Bookmark,
  CalendarDays,
  Store,
  ShoppingBasket,
  Heart,
  Search,
} from 'lucide-react';
import { pageMetadata, breadcrumbJsonLd, serializeJsonLd } from '@/lib/seo';
import { getUpcomingEvents, contentPath, formatEventDate } from '@/lib/discoveryContent';
import prisma from '@/lib/prisma';
import { publicMakerWhere } from '@/lib/makers';
export const dynamic = 'force-dynamic';
export const metadata = pageMetadata({
  title: guideTitle,
  description: guideDescription,
  path: guidePath,
  image: '/images/editorial/rice-and-curry.webp',
});
const collections = [
  {
    title: 'Independent bakeries',
    description: 'Explore local bread, pastries and cakes.',
    href: '/explore/bakeries',
    icon: ShoppingBasket,
  },
  {
    title: 'Coffee and café culture',
    description: 'Find local cafés and coffee makers.',
    href: '/explore/coffee-cafes',
    icon: Heart,
  },
  {
    title: 'Food gifts and hampers',
    description: 'Find gifts for your next occasion.',
    href: '/gifting',
    icon: ShoppingBasket,
  },
  {
    title: 'Sri Lankan food culture',
    description: 'Discover traditional dishes and stories.',
    href: '/food-atlas',
    icon: Compass,
  },
  {
    title: 'Christmas and seasonal food',
    description: 'Explore seasonal guides and businesses.',
    href: '/seasonal',
    icon: CalendarDays,
  },
  {
    title: 'Wholesale sourcing',
    description: 'Connect with food suppliers directly.',
    href: '/trade',
    icon: Store,
  },
];
export default async function FoodGuide() {
  const [events, newBusinesses] = await Promise.all([
    getUpcomingEvents().catch(() => null),
    prisma.supplier
      .findMany({
        where: { ...publicMakerWhere, createdAt: { gte: new Date(Date.now() - 30 * 86400000) } },
        select: { id: true, name: true, makerHandle: true, makerTown: true },
        orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
        take: 12,
      })
      .catch(() => null),
  ]);
  return (
    <div className="fp26-shell py-8 space-y-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd(
            breadcrumbJsonLd([
              { name: 'Home', path: '/' },
              { name: 'Food guide', path: '/food-guide' },
            ]),
          ),
        }}
      />
      <header className="rounded-3xl bg-fp-charcoal p-6 text-fp-on-dark sm:p-12">
        <p className="text-xs font-semibold uppercase tracking-widest text-fp-leaf">FreshPick · Food guide</p>
        <h1 className="mt-4 font-heading text-5xl sm:text-7xl">Sri Lanka food guide</h1>
        <p className="mt-4 max-w-2xl text-lg leading-8">
          Start with hoppers for breakfast, try rice and curry for lunch and listen for the clatter of kottu on a
          hot griddle in the evening. Use the Sinhala and Tamil names below to recognise dishes on a menu.
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2">
          <Link href="/locations/colombo" className="fp26-action">
            Where to eat in Colombo
          </Link>
          <Link
            href={breakfastTrailPath}
            className="inline-flex min-h-11 items-center gap-2 underline underline-offset-4"
          >
            Colombo breakfast map <ArrowUpRight aria-hidden size={16} />
          </Link>
        </div>
      </header>
      <MealGuide />
      <section className="rounded-2xl bg-fp-mint p-6 text-fp-charcoal">
        <h2 className="font-heading text-3xl">How do I find places to eat nearby?</h2>
        <p className="mt-3 max-w-3xl leading-7">
          Search by town and dish, then check the business’s own menu and opening hours before you visit. For a
          morning in Colombo 7, the breakfast trail links three stops with menus and directions.
        </p>
        <div className="mt-3 flex flex-wrap gap-x-6">
          <Link className="inline-flex min-h-11 items-center underline" href="/eat-drink">
            Find restaurants and cafés
          </Link>
          <Link className="inline-flex min-h-11 items-center underline" href="/experiences">
            See food events
          </Link>
          <Link className="inline-flex min-h-11 items-center underline" href="/kitchen">
            Cook at home
          </Link>
        </div>
      </section>
      <section aria-labelledby="collections">
        <h2 id="collections" className="font-heading text-3xl font-semibold">
          Explore by interest
        </h2>
        <p className="mt-2 text-muted-foreground">
          Share these discovery searches with friends, or save individual finds to your own collections.
        </p>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {collections.map(({ title, description, href, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className="rounded-2xl bg-fp-charcoal-raised p-6 text-fp-on-dark hover:bg-fp-charcoal-raised focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4"
            >
              <Icon className="text-fp-leaf" size={25} aria-hidden="true" />
              <h3 className="mt-4 text-xl font-semibold">{title}</h3>
              <p className="mt-2 text-sm text-fp-on-dark-muted">{description}</p>
              <span className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-fp-leaf">
                Explore <ArrowUpRight size={16} aria-hidden="true" />
              </span>
            </Link>
          ))}
        </div>
      </section>
      <details className="rounded-2xl bg-fp-charcoal p-6 text-white">
        <summary className="cursor-pointer font-semibold">Search, saved picks and other tools</summary>
        <div className="mt-6 flex flex-wrap gap-3">
          {[
            { href: '/discover', label: 'Find food by town', icon: MapPin },
            { href: '/food-feed', label: 'FreshPick feed', icon: Compass },
            { href: '/following', label: 'Your following feed', icon: Heart },
            { href: '/ask-freshpick', label: 'Ask FreshPick', icon: Search },
            { href: '/saved', label: 'Your saved picks', icon: Bookmark },
            { href: '/food-passport', label: 'Your food passport', icon: Bookmark },
            { href: '/price-explorer', label: 'Explore listed prices', icon: Search },
          ].map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className="inline-flex min-h-12 items-center gap-2 rounded-full border border-fp-leaf px-4 py-2 text-sm font-semibold text-fp-leaf hover:bg-fp-charcoal-raised focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4"
            >
              <Icon size={18} aria-hidden="true" />
              {label}
            </Link>
          ))}
        </div>
      </details>
      <WeeklyDiscoveryLinks />
      <section aria-labelledby="radar">
        <h2 id="radar" className="font-heading text-3xl font-semibold">
          FreshPick Radar
        </h2>
        <p className="mt-2 text-muted-foreground">
          Recently created, currently public business listings (not necessarily newly opened businesses).
        </p>
        {newBusinesses === null ? (
          <p role="alert">Business listings are temporarily unavailable.</p>
        ) : newBusinesses.length ? (
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {newBusinesses.map((b) => (
              <Link
                key={b.id}
                href={'/makers/' + b.makerHandle}
                className="rounded-xl border border-border p-4 hover:underline"
              >
                <h3 className="font-semibold">{b.name}</h3>
                <p className="text-sm text-muted-foreground">{b.makerTown || 'Sri Lanka'}</p>
              </Link>
            ))}
          </div>
        ) : (
          <p className="mt-3">
            No recent listings yet.{' '}
            <Link className="underline" href="/makers">
              Browse businesses
            </Link>
          </p>
        )}
      </section>
      <section aria-labelledby="events">
        <h2 id="events" className="font-heading text-3xl font-semibold">
          Food events
        </h2>
        <p className="mt-2 text-muted-foreground">
          Published events with an upcoming or current end date. Confirm details with organisers.
        </p>
        {events === null ? (
          <p role="alert">Events are temporarily unavailable.</p>
        ) : events.length ? (
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {events.slice(0, 12).map((e) => (
              <Link
                key={e.slug}
                href={contentPath(e.kind, e.slug)}
                className="rounded-xl border border-border p-5 hover:underline"
              >
                <h3 className="font-semibold">{e.title}</h3>
                <p className="text-sm">
                  {e.startsAt ? formatEventDate(e.startsAt) : ''} · {e.location || 'Sri Lanka'}
                </p>
                <p className="mt-2 text-sm text-muted-foreground">{e.summary}</p>
              </Link>
            ))}
          </div>
        ) : (
          <p className="mt-3">
            No published upcoming events yet.{' '}
            <Link className="underline" href="/experiences">
              Explore experiences
            </Link>
          </p>
        )}
      </section>
      <section className="rounded-2xl bg-fp-mint p-6 text-fp-charcoal">
        <h2 className="text-xl font-semibold">Keep discovering</h2>
        <div className="mt-3 flex flex-wrap gap-4">
          {[
            ['/fresh', 'Fresh this week'],
            ['/drops', 'Food drops'],
            ['/requests', 'Request food'],
            ['/makers', 'Find a business'],
            ['/stories', 'Read the journal'],
          ].map(([href, label]) => (
            <Link
              key={href}
              href={href}
              className="inline-flex min-h-11 items-center underline underline-offset-4"
            >
              {label}
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
