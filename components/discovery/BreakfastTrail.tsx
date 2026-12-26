'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Bookmark, Check, Share2, ArrowUpRight, MapPin, Navigation, ChevronDown } from 'lucide-react';

import { usePassport } from './FoodPassport';
import { useSavedPicksStatus } from '@/components/makers/SavedPicks';
import {
  breakfastStops,
  breakfastTrailPath,
  breakfastTrailTitle,
  breakfastStopHref,
  breakfastProgress,
  breakfastShareText,
  breakfastDirections,
} from '@/lib/breakfastTrail';

function track(event: string, stop?: string) {
  try {
    window.gtag?.('event', event, { trail: 'colombo-breakfast-trail', ...(stop ? { stop } : {}) });
  } catch {
    /* analytics must not interrupt discovery */
  }
}
export default function BreakfastTrail() {
  const passport = usePassport(),
    saved = useSavedPicksStatus();
  const [mapFailed, setMapFailed] = useState(false);
  const [selected, setSelected] = useState<string>(breakfastStops[0].id),
    [includeProgress, setIncludeProgress] = useState(false),
    [notice, setNotice] = useState(''),
    [error, setError] = useState('');
  const opened = useRef(false),
    pendingSave = useRef<string | null>(null);
  const count = breakfastProgress(passport.entries);
  useEffect(() => {
    if (opened.current) return;
    opened.current = true;
    track('trail_opened');
    if (new URLSearchParams(window.location.search).get('from') === 'share') track('trail_shared_link_visit');
  }, []);
  useEffect(() => {
    const sync = () => {
      const stop = breakfastStops.find((s) => '#stop-' + s.id === window.location.hash);
      if (stop) setSelected(stop.id);
    };
    sync();
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, []);
  useEffect(() => {
    if (pendingSave.current && saved.picks.some((p) => p.href === breakfastStopHref(pendingSave.current!))) {
      track('trail_stop_saved', pendingSave.current);
      pendingSave.current = null;
    } else if (saved.error) {
      pendingSave.current = null;
    }
  }, [saved.picks, saved.error]);
  function select(id: string) {
    setSelected(id);
    window.history.replaceState(null, '', '#stop-' + id);
  }
  async function toggle(stop: (typeof breakfastStops)[number]) {
    setError('');
    const href = breakfastStopHref(stop.id);
    const exists = saved.picks.some((p) => p.href === href);
    pendingSave.current = exists ? null : stop.id;
    try {
      await saved.toggle({ href, title: stop.name, kind: 'Breakfast trail stop' });
    } catch (e) {
      pendingSave.current = null;
      setError(e instanceof Error ? e.message : 'Unable to save this stop.');
    }
  }
  function stamp(stop: (typeof breakfastStops)[number]) {
    if (passport.markTried(breakfastStopHref(stop.id), stop.name)) track('trail_stop_tried', stop.id);
  }
  const shareUrl = () => new URL(breakfastTrailPath + '?from=share', window.location.origin).href;
  async function copy() {
    try {
      const text = breakfastShareText(count, includeProgress);
      await navigator.clipboard.writeText(text ? text + ' ' + shareUrl() : shareUrl());
      setNotice('Copied.');
    } catch {
      setNotice('Copy the public trail address from your browser.');
    }
  }
  async function share() {
    setNotice('');
    track('trail_share_initiated');
    const text = breakfastShareText(count, includeProgress);
    if (navigator.share) {
      try {
        await navigator.share({ title: breakfastTrailTitle, url: shareUrl(), ...(text ? { text } : {}) });
        setNotice('Share sheet closed.');
        return;
      } catch (e) {
        if (e instanceof Error && e.name === 'AbortError') return;
      }
    }
    await copy();
  }
  const current = breakfastStops.find((stop) => stop.id === selected)!;
  return (
    <div className="fp26-shell py-6 sm:py-9">
      <header id="trail-map" className="scroll-mt-32 mb-5">
        <Link href="/locations/colombo" className="inline-flex gap-1 items-center text-sm underline">
          <MapPin size={15} /> Colombo 7, Sri Lanka
        </Link>
        <h1 className="mt-2 font-heading text-4xl sm:text-6xl">{breakfastTrailTitle}</h1>
        <p className="mt-2">Pick a pin for breakfast ideas and directions. Visit the three stops in any order.</p>
      </header>
      <div className="grid gap-4 lg:grid-cols-[1.45fr_1fr] lg:gap-7">
        <section aria-label="Trail map" className="min-w-0">
          {!mapFailed ? (
            <div className="relative overflow-hidden rounded-2xl border border-border aspect-[640/460]">
              <Image
                src="/images/colombo-breakfast.svg"
                alt="Street map of Colombo 7 around Viharamahadevi Park and Independence Avenue"
                unoptimized
                priority
                fill
                onError={() => setMapFailed(true)}
              />
              {breakfastStops.map((stop, i) => {
                // Fixed projection of the local street map. Keep the origin independent of the stop list.
                const x = 320 + (stop.lon - 79.864245) * 46603.37778,
                  y = 230 - (stop.lat - 6.909435) * 46944.3;
                return (
                  <button
                    key={stop.id}
                    type="button"
                    aria-label={`Stop ${i + 1}: ${stop.name}`}
                    aria-pressed={selected === stop.id}
                    aria-controls={'stop-' + stop.id}
                    onClick={() => select(stop.id)}
                    style={{ left: (x / 640) * 100 + '%', top: (y / 460) * 100 + '%' }}
                    className={
                      'absolute -translate-x-1/2 -translate-y-1/2 rounded-full size-11 border-[3px] border-white text-lg font-bold shadow-md ' +
                      (selected === stop.id
                        ? 'bg-fp-leaf text-fp-charcoal ring-4 ring-fp-green-ink/40'
                        : 'bg-fp-charcoal text-white')
                    }
                  >
                    {i + 1}
                  </button>
                );
              })}
            </div>
          ) : (
            <p role="status">Map unavailable. Select a stop below for directions.</p>
          )}
          <div className="mt-2 flex flex-wrap items-center justify-between gap-x-2 text-xs underline">
            <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">
              © OpenStreetMap contributors
            </a>
            <a
              href={`https://www.openstreetmap.org/?mlat=${current.lat}&mlon=${current.lon}#map=17/${current.lat}/${current.lon}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 min-h-8"
            >
              Open full map <ArrowUpRight size={14} />
            </a>
          </div>
        </section>
        <section aria-label="Breakfast stops" className="space-y-2">
          <p role="status" className="sr-only">
            Selected {current.name}
          </p>
          {breakfastStops.map((stop, i) => {
            const href = breakfastStopHref(stop.id),
              tried = passport.entries.some((e) => e.href === href),
              isSaved = saved.picks.some((p) => p.href === href),
              active = selected === stop.id;
            return (
              <article
                key={stop.id}
                id={'stop-' + stop.id}
                className={
                  'scroll-mt-32 rounded-2xl border ' +
                  (active ? 'bg-fp-mint text-fp-charcoal border-fp-line-strong' : 'border-border')
                }
              >
                <h2>
                  <button
                    onClick={() => select(stop.id)}
                    aria-expanded={active}
                    aria-disabled={active}
                    disabled={active}
                    aria-controls={'detail-' + stop.id}
                    className="flex w-full items-center gap-3 disabled:opacity-100 text-left px-4 py-3 font-sans text-base font-semibold sm:text-lg"
                  >
                    <span
                      className={
                        'grid shrink-0 place-items-center rounded-full size-8 text-sm ' +
                        (active ? 'bg-fp-leaf text-fp-charcoal' : 'bg-fp-charcoal text-white')
                      }
                    >
                      {i + 1}
                    </span>
                    {stop.name}
                    {tried && <Check aria-label="Tried" size={17} />}
                    <ChevronDown className={'ml-auto shrink-0 ' + (active ? 'rotate-180' : '')} size={17} />
                  </button>
                </h2>
                <div id={'detail-' + stop.id} hidden={!active} className="px-4 pb-4">
                  <p className="text-sm">{stop.address}</p>
                  <p className="font-heading text-2xl mt-3">{stop.dish}</p>
                  <p className="text-sm my-1">{stop.reason}</p>
                  <div className="flex flex-wrap items-center gap-x-5 text-sm">
                    <a
                      href={breakfastDirections(stop)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex gap-2 min-h-11 items-center font-bold underline"
                    >
                      <Navigation size={16} />
                      Directions
                    </a>
                    <a
                      href={stop.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-11 items-center underline"
                    >
                      Venue menu <ArrowUpRight size={15} />
                    </a>
                  </div>
                  <div className="flex flex-wrap gap-2 mt-2 text-sm">
                    <button
                      type="button"
                      disabled={!saved.ready || saved.busy}
                      aria-pressed={isSaved}
                      onClick={() => void toggle(stop)}
                      className="inline-flex min-h-11 items-center gap-1 rounded-full border border-fp-line-strong px-3 font-semibold disabled:opacity-60"
                    >
                      <Bookmark size={16} fill={isSaved ? 'currentColor' : 'none'} />
                      {isSaved ? 'Saved · remove' : 'Save stop'}
                    </button>
                    <button
                      type="button"
                      disabled={!passport.ready || tried}
                      aria-pressed={tried}
                      onClick={() => stamp(stop)}
                      className="inline-flex min-h-11 items-center gap-2 rounded-full bg-fp-charcoal px-4 font-semibold text-fp-leaf disabled:opacity-80"
                    >
                      {tried && <Check size={16} />} {tried ? 'Tried' : 'Mark as tried'}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
          {(error || saved.error || passport.error) && (
            <p role="alert">{error || saved.error || passport.error}</p>
          )}
        </section>
      </div>
      <section
        aria-label="Your trail progress"
        className="my-5 rounded-2xl bg-fp-charcoal text-white p-5 sm:p-6 flex flex-wrap gap-5 items-center justify-between"
      >
        <div>
          <div className="flex items-center flex-wrap gap-3">
            <Link href="/food-passport" className="font-heading text-3xl underline underline-offset-4">
              My Food Passport
            </Link>
            <p role="status" className="font-semibold text-fp-leaf">
              {passport.ready ? count + ' of 3 tried' : 'Loading progress…'}
            </p>
          </div>
          <p className="text-sm mt-2">
            Mark a stop as tried to add a private stamp. Save it to{' '}
            <Link href="/saved" className="underline">
              My Saved Picks
            </Link>{' '}
            to visit later.
          </p>
        </div>
        <div className="flex gap-2" aria-hidden>
          {breakfastStops.map((s, i) => (
            <span
              key={s.id}
              className={
                'grid place-items-center size-11 rounded-full border-2 ' +
                (passport.entries.some((e) => e.href === breakfastStopHref(s.id))
                  ? 'bg-fp-leaf border-fp-leaf text-fp-charcoal'
                  : 'border-dashed border-white/50')
              }
            >
              {passport.entries.some((e) => e.href === breakfastStopHref(s.id)) ? <Check /> : i + 1}
            </span>
          ))}
        </div>
      </section>
      <section aria-label="Share this trail" className="flex flex-wrap items-center gap-x-5 text-sm">
        <button
          type="button"
          className="inline-flex min-h-11 items-center gap-2 rounded-full bg-brand-action px-5 font-semibold text-fp-charcoal"
          onClick={() => void share()}
        >
          <Share2 size={18} />
          Share trail
        </button>
        <button
          type="button"
          className="min-h-11 underline"
          onClick={() => {
            track('trail_share_initiated');
            void copy();
          }}
        >
          Copy link
        </button>
        <label className="flex min-h-11 items-center gap-2">
          <input
            type="checkbox"
            checked={includeProgress}
            onChange={(e) => setIncludeProgress(e.target.checked)}
          />{' '}
          Include my progress in the message
        </label>
        {includeProgress && <p>{breakfastShareText(count, true)}</p>}
        <p role="status">{notice}</p>
      </section>
      <details className="mt-4 text-sm">
        <summary className="cursor-pointer py-3">About these picks and map locations</summary>
        <p>
          FreshPick selected these places independently. Check the menu, location and opening hours with each venue
          before you go.
        </p>
        {breakfastStops.map((stop) => (
          <p key={stop.id} className="mt-2">
            {stop.name} ·{' '}
            <a href={stop.locationSource} rel="noopener noreferrer" target="_blank" className="underline">
              Address source
            </a>
            {'dishSource' in stop && (
              <>
                {' '}
                ·{' '}
                <a href={stop.dishSource} rel="noopener noreferrer" target="_blank" className="underline">
                  Dish source
                </a>
              </>
            )}
          </p>
        ))}
      </details>
    </div>
  );
}
