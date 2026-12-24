'use client';
import { Store, Utensils, Package, Plus } from 'lucide-react';
import { dishShortName } from '@/lib/dishPhotography';
import { atlasHref, completedDishTrail, type DishChoice } from '@/lib/foodDiscovery';
import { breakfastProgress, breakfastStops, isBreakfastStopHref } from '@/lib/breakfastTrail';
import { trackAcquisition } from '@/lib/acquisitionAnalytics';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import { readPassport, passportHref, passportKind, type PassportEntry as Entry } from '@/lib/foodPassport';
function read(key: string): Entry[] {
  try {
    return readPassport(localStorage.getItem(key) || '[]');
  } catch {
    return [];
  }
}
export function usePassport() {
  const { user, loading } = useAuth();
  const owner = user?._id || user?.userId || 'guest';
  const key = 'freshpick:passport:' + owner;
  const [state, setState] = useState<{ key: string; entries: Entry[] }>({ key: '', entries: [] });
  const [error, setError] = useState('');
  useEffect(() => {
    if (loading) return;
    const refresh = () => setState({ key, entries: read(key) });
    refresh();
    setError('');
    window.addEventListener('storage', refresh);
    window.addEventListener('freshpick:passport', refresh);
    return () => {
      window.removeEventListener('storage', refresh);
      window.removeEventListener('freshpick:passport', refresh);
    };
  }, [key, loading]);
  const ready = !loading && state.key === key;
  function remove(href: string) {
    if (!ready) return;
    try {
      const next = read(key).filter((e) => e.href !== href);
      localStorage.setItem(key, JSON.stringify(next));
      setState({ key, entries: next });
      setError('');
      window.dispatchEvent(new Event('freshpick:passport'));
    } catch {
      setError('Unable to update this device.');
    }
  }
  function markTried(href: string, title: string) {
    if (!ready || !passportHref(href)) return false;
    try {
      const current = read(key);
      if (current.some((e) => e.href === href)) return false;
      if (current.length >= 200) {
        setError('Your Passport holds 200 stamps. Remove a stamp before adding another.');
        return false;
      }
      const next = [{ href, title: title.slice(0, 150), date: new Date().toISOString() }, ...current];
      localStorage.setItem(key, JSON.stringify(next));
      setState({ key, entries: next });
      setError('');
      window.dispatchEvent(new Event('freshpick:passport'));
      trackAcquisition('passport_stamp');
      if (
        completedDishTrail(href, next) ||
        (isBreakfastStopHref(href) && breakfastProgress(next) === breakfastStops.length)
      )
        trackAcquisition('trail_complete');
      return true;
    } catch {
      setError('Unable to save on this device.');
      return false;
    }
  }
  function note(href: string, note: string) {
    if (!ready) return false;
    try {
      const next = read(key).map((e) => (e.href === href ? { ...e, note: note.trim().slice(0, 300) } : e));
      localStorage.setItem(key, JSON.stringify(next));
      setState({ key, entries: next });
      setError('');
      window.dispatchEvent(new Event('freshpick:passport'));
      return true;
    } catch {
      setError('Unable to save on this device.');
      return false;
    }
  }
  return { ready, entries: ready ? state.entries : [], remove, markTried, note, error };
}
export function TriedButton({ href, title, visit=false }: { href: string; title: string; visit?: boolean }) {
  const p = usePassport(),
    tried = p.entries.some((e) => e.href === href);
  return (
    <span>
      <button
        className="inline-flex min-h-11 items-center rounded-full border border-border px-4 text-sm font-semibold"
        type="button"
        disabled={!p.ready}
        aria-pressed={tried}
        onClick={() => (tried ? p.remove(href) : p.markTried(href, title))}
      >
        {visit ? (tried ? '✓ Visited' : 'Mark as visited') : tried ? '✓ Tried' : 'Mark as tried'}
      </button>
      {p.error && (
        <span role="alert" className="block text-sm">
          {p.error}
        </span>
      )}
    </span>
  );
}

// Original line drawings for the three optional first stamps.
const sketches = [
  { slug: 'hoppers', color: 'text-fp-green-ink' },
  { slug: 'kottu', color: 'text-fp-green-ink' },
  { slug: 'kiribath', color: 'text-fp-muted' },
];
function DishSketch({ slug }: { slug: string }) {
  return (
    <svg
      viewBox="0 0 80 80"
      className="size-12 min-[360px]:size-16 sm:size-20 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <circle cx="40" cy="40" r="37" strokeDasharray="2 4" />
      <circle cx="40" cy="40" r="33" strokeWidth="1" />
      {slug === 'hoppers' ? (
        <g transform="rotate(-13 40 40)">
          <path d="M14 36q9 29 26 27t26-27" fill="#b9ed93" />
          <ellipse cx="40" cy="36" rx="26" ry="17" fill="#e8f4df" />
          <path d="M25 37c1-6 6-5 9-8s10-5 14 0 10 2 10 10-13 10-18 8-17 0-15-10Z" fill="white" />
          <circle cx="42" cy="36" r="7" fill="#61b547" />
          <path d="M21 32l3-3m30-2 3 2M30 25l2-1" />
        </g>
      ) : slug === 'kottu' ? (
        <g>
          <path d="M32 23q-5-3 0-8m8 8q-5-3 0-8m8 8q-5-3 0-8" />
          <path d="M17 41l4-6 6-1 2-5 6 2 6-4 5 5 7-2 3 5 6 1 2 6" fill="#b9ed93" />
          <path d="M26 39l4-3 4 2m5-3 3 3 4-2m5 0 4 3M15 42h50q-3 14-18 17v4H33v-4q-15-3-18-17Z" fill="#e8f4df" />
          <path d="M19 48h42" />
        </g>
      ) : (
        <g fill="#ffd27b">
          <path d="M21 39l12-13 17 3 1 9-13 12-17-3zM39 46l13-12 13 4v8L54 58l-15-5zM15 49l12-12 17 4v8L32 61l-17-4z" />
          <path d="M15 49l17 4 12-12m-12 12v8M21 39l7 1m16 7 10 3 11-12M54 50v8M37 21l-2-4m8 6 3-5" />
        </g>
      )}
    </svg>
  );
}

export function PassportList({ dishes }: { dishes: DishChoice[] }) {
  const p = usePassport();
  const [filter, setFilter] = useState('All');
  const [saved, setSaved] = useState('');
  const starters = sketches.flatMap(({ slug, color }) =>
    dishes.filter((d) => d.slug === slug).map((d) => ({ ...d, color })),
  );
  const kinds = Array.from(new Set(p.entries.map((e) => passportKind(e.href))));
  const active = kinds.some((k) => k === filter) ? filter : 'All';
  const rows = p.entries.filter((e) => active === 'All' || passportKind(e.href) === active);
  if (!p.ready) return <p role="status">Opening your Passport…</p>;
  return (
    <>
      {p.error && <p role="alert">{p.error}</p>}
      {!p.entries.length ? (
        <>
          <h2 className="font-heading text-3xl sm:text-4xl">Add your first stamp</h2>
          {starters.length > 0 ? (
            <>
              <p className="mt-2">Already tried one of these Sri Lankan dishes?</p>
              <ul className="my-5 divide-y divide-dashed divide-fp-line sm:grid sm:grid-cols-3 sm:divide-y-0 sm:divide-x">
                {starters.map((dish) => (
                  <li key={dish.slug} className="flex items-center gap-2 py-2 sm:flex-col sm:text-center">
                    <span className={dish.color}>
                      <DishSketch slug={dish.slug} />
                    </span>
                    <Link className="font-semibold underline underline-offset-4" href={atlasHref(dish.slug)}>
                      {dishShortName(dish.name)}
                    </Link>
                    <button
                      type="button"
                      aria-label={'Mark as tried · ' + dishShortName(dish.name)}
                      onClick={() => {
                        setSaved('');
                        p.markTried(atlasHref(dish.slug), dish.name);
                      }}
                      className="inline-flex min-h-11 items-center justify-center gap-1 rounded-full bg-fp-charcoal text-fp-leaf px-3 text-sm font-semibold ml-auto sm:ml-0 sm:mt-auto"
                    >
                      <Plus size={14} className="hidden min-[360px]:block" aria-hidden />
                      Mark as tried
                    </button>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="my-3">Open a dish or a place you’ve visited and tap Mark as tried.</p>
          )}
        </>
      ) : (
        <>
          <div className="flex flex-wrap gap-2 justify-between items-center">
            <h2 aria-live="polite" className="font-heading text-3xl sm:text-4xl">
              {p.entries.length} {p.entries.length === 1 ? 'stamp' : 'stamps'}
            </h2>
            {kinds.length > 1 && (
              <select
                className="border rounded-lg p-2 bg-transparent"
                aria-label="Filter stamps"
                value={active}
                onChange={(e) => setFilter(e.target.value)}
              >
                {['All', ...kinds].map((k) => (
                  <option key={k} value={k}>
                    {k === 'All' ? 'All stamps' : k === 'Business' ? 'Places' : k + 's'}
                  </option>
                ))}
              </select>
            )}
          </div>
          <ul className="divide-y divide-dashed divide-fp-line max-h-[65vh] overflow-y-auto my-3">
            {rows.map((e) => {
              const kind = passportKind(e.href);
              const sketch = sketches.find((d) => atlasHref(d.slug) === e.href);
              const Icon = kind === 'Dish' ? Utensils : kind === 'Business' ? Store : Package;
              return (
                <li key={e.href} className="py-4 px-1">
                  <div className="flex gap-4 items-center">
                    {sketch ? (
                      <span className={sketch.color}>
                        <DishSketch slug={sketch.slug} />
                      </span>
                    ) : (
                      <div
                        aria-hidden
                        className="flex shrink-0 size-16 items-center justify-center border-4 border-double border-fp-line-strong text-fp-green-ink rounded-full -rotate-12"
                      >
                        <Icon size={30} />
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="text-xs uppercase tracking-wide">
                        {kind === 'Business' ? 'Place' : kind} ·{' '}
                        {new Date(e.date).toLocaleDateString('en-GB', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </p>
                      <Link
                        className="font-heading text-2xl underline decoration-1 underline-offset-4 break-words"
                        href={e.href}
                      >
                        {e.title}
                      </Link>
                    </div>
                  </div>
                  <form
                    className="mt-4 text-sm"
                    onSubmit={(event) => {
                      event.preventDefault();
                      const note = String(new FormData(event.currentTarget).get('note') || '');
                      setSaved(p.note(e.href, note) ? e.href : '');
                    }}
                  >
                    <label className="block">
                      Your private tasting note
                      <textarea
                        key={e.note || ''}
                        name="note"
                        maxLength={300}
                        defaultValue={e.note || ''}
                        onChange={() => setSaved('')}
                        placeholder="What would you order again?"
                        className="mt-1 w-full rounded-lg border border-fp-line bg-white/60 p-3"
                        rows={2}
                      />
                    </label>
                    <div className="flex gap-3 items-center flex-wrap">
                      <button type="submit" className="min-h-11 font-semibold underline">
                        Save note
                      </button>
                      <span role="status">{saved === e.href ? 'Note saved on this device.' : ''}</span>
                      <button
                        type="button"
                        className="min-h-11 ml-auto underline"
                        onClick={() => {
                          setSaved('');
                          p.remove(e.href);
                        }}
                      >
                        Remove
                      </button>
                    </div>
                  </form>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </>
  );
}
