'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, Shuffle } from 'lucide-react';
import { useSavedPicks } from '@/components/makers/SavedPicks';
import { discoveryPreferenceKey, normalizeDiscoveryPreference } from '@/lib/discoveryPreferences';
import { trackAcquisition } from '@/lib/acquisitionAnalytics';
import { atlasHref, foodTrails, suggestions, type DishChoice } from '@/lib/foodDiscovery';
import { usePassport } from './FoodPassport';

const words = {
  title: 'What are you craving?',
  all: 'For you',
  more: 'Next idea',
  find: 'Search listings',
  learn: 'Read about it',
  empty: 'You’ve tried every dish here.',
  why: ['From the Food Atlas', 'Similar to your saved or tried dishes', 'On your saved list'],
};
export default function DishPicker({ dishes }: { dishes: DishChoice[] }) {
  const { entries, ready } = usePassport(),
    saved = useSavedPicks();
  const [mood, setMood] = useState(''),
    [index, setIndex] = useState(0);
  const [area, setArea] = useState('');
  useEffect(() => {
    function refresh() {
      try {
        setArea(
          normalizeDiscoveryPreference(JSON.parse(localStorage.getItem(discoveryPreferenceKey) || 'null')).area,
        );
      } catch {
        setArea('');
      }
    }
    refresh();
    window.addEventListener('freshpick:preferences-cleared', refresh);
    window.addEventListener('storage', refresh);
    return () => {
      window.removeEventListener('freshpick:preferences-cleared', refresh);
      window.removeEventListener('storage', refresh);
    };
  }, []);
  const trails = foodTrails(dishes);
  if (!trails.length) return null;
  const choices = suggestions(dishes, mood, saved, entries);
  const choice = choices[index % choices.length];
  return (
    <details>
      <summary>Pick a dish</summary>
      <section className="mb-4 space-y-5 rounded-2xl bg-fp-charcoal p-5 text-fp-on-dark sm:p-8">
        <div className="flex flex-wrap justify-between items-center gap-3">
          <h2 className="font-serif text-3xl sm:text-4xl">{words.title}</h2>
        </div>
        <div className="flex flex-wrap gap-2">
          {[{ id: '', labels: [words.all] }, ...trails].map((m) => (
            <button
              key={m.id}
              aria-pressed={mood === m.id}
              onClick={() => {
                setMood(m.id);
                setIndex(0);
              }}
              className={
                'rounded-full border px-4 min-h-11 ' +
                (mood === m.id ? 'bg-fp-leaf border-transparent text-fp-charcoal' : 'border-white/40')
              }
            >
              {m.labels[0]}
            </button>
          ))}
        </div>
        <div aria-live="polite" className="border-t border-white/25 pt-5">
          {!ready ? (
            '…'
          ) : !choice ? (
            words.empty
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm text-fp-leaf">
                  {words.why[choice.rank]} · {choice.menu.labels[0]}
                </p>
                <h3 className="my-2 text-2xl font-semibold">
                  {choice.dish.name}
                </h3>
                <div className="flex flex-wrap gap-5">
                  <Link
                    className="inline-flex items-center underline"
                    onClick={() => trackAcquisition('pick_open')}
                    href={atlasHref(choice.dish.slug)}
                  >
                    {words.learn}
                    <ArrowUpRight aria-hidden size={16} />
                  </Link>
                  <Link
                    className="inline-flex items-center underline"
                    href={'/discover?' + new URLSearchParams({ q: choice.dish.search, ...(area ? { area } : {}) })}
                  >
                    {words.find} {area}
                  </Link>
                </div>
              </div>
              {choices.length > 1 && (
                <button className="inline-flex items-center min-h-11 gap-2" onClick={() => setIndex((i) => i + 1)}>
                  <Shuffle size={18} aria-hidden />
                  {words.more}
                </button>
              )}
            </div>
          )}
        </div>
      </section>
    </details>
  );
}
