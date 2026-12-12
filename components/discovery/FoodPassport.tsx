'use client';
import { completedDishTrail } from '@/lib/foodDiscovery';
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
    if (!ready) return;
    try {
      const next = read(key).map((e) => (e.href === href ? { ...e, note: note.trim().slice(0, 300) } : e));
      localStorage.setItem(key, JSON.stringify(next));
      setState({ key, entries: next });
      setError('');
      window.dispatchEvent(new Event('freshpick:passport'));
    } catch {
      setError('Unable to save on this device.');
    }
  }
  return { ready, entries: ready ? state.entries : [], remove, markTried, note, error };
}
export function TriedButton({ href, title }: { href: string; title: string }) {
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
        {tried ? '✓ Tried' : 'Mark as tried'}
      </button>
      {p.error && (
        <span role="alert" className="block text-sm">
          {p.error}
        </span>
      )}
    </span>
  );
}
export function PassportList() {
  const p = usePassport(),
    [filter, setFilter] = useState('All');
  const rows = p.entries.filter((e) => filter === 'All' || passportKind(e.href) === filter);
  return (
    <div className="space-y-5">
      {p.error && <p role="alert">{p.error}</p>}
      {!p.ready ? (
        <p role="status">Loading your passport…</p>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {['All', 'Dish', 'Business', 'Product'].map((k) => (
              <button
                type="button"
                key={k}
                aria-pressed={filter === k}
                onClick={() => setFilter(k)}
                className={
                  filter === k
                    ? 'rounded-xl bg-[#191c19] p-4 text-[#c6ee76]'
                    : 'rounded-xl border border-border p-4'
                }
              >
                <span className="block text-2xl font-semibold">
                  {p.entries.filter((e) => k === 'All' || passportKind(e.href) === k).length}
                </span>
                {k === 'All'
                  ? 'Total tried'
                  : k === 'Business'
                    ? 'Businesses'
                    : k === 'Dish'
                      ? 'Dishes'
                      : 'Products'}
              </button>
            ))}
          </div>
          {!rows.length ? (
            <div className="rounded-xl border p-5">
              <p>No entries in this category yet. Mark a dish, business or offering as tried.</p>
              <div className="mt-3 flex gap-4">
                <Link href="/food-atlas" className="underline">
                  Explore dishes
                </Link>
                <Link href="/makers" className="underline">
                  Discover businesses
                </Link>
              </div>
            </div>
          ) : (
            <ul className="grid gap-3 sm:grid-cols-2">
              {rows.map((e) => (
                <li key={e.href} className="rounded-xl border border-border p-4 space-y-2">
                  <p className="text-xs font-semibold text-brand-green">{passportKind(e.href)}</p>
                  <Link className="font-semibold underline" href={e.href}>
                    {e.title}
                  </Link>
                  <p className="text-sm text-muted-foreground">Marked tried {e.date.slice(0, 10)}</p>
                  <form
                    onSubmit={(event) => {
                      event.preventDefault();
                      p.note(e.href, String(new FormData(event.currentTarget).get('note') || ''));
                    }}
                  >
                    <label className="block text-sm">
                      Your private tasting note
                      <textarea
                        key={e.href + ':' + (e.note || '')}
                        name="note"
                        maxLength={300}
                        defaultValue={e.note || ''}
                        className="mt-1 w-full rounded-lg border border-border bg-background p-2"
                        rows={2}
                      />
                    </label>
                    <button type="submit" className="min-h-11 underline text-sm">
                      Save note
                    </button>
                  </form>
                  <button type="button" className="min-h-11 underline text-sm" onClick={() => p.remove(e.href)}>
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
