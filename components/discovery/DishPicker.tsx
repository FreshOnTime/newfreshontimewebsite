'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, Shuffle } from 'lucide-react';
import { useSavedPicks } from '@/components/makers/SavedPicks';
import { discoveryPreferenceKey, normalizeDiscoveryPreference } from '@/lib/discoveryPreferences';
import { trackAcquisition } from '@/lib/acquisitionAnalytics';
import { atlasHref, foodTrails, names, suggestions, type DishChoice } from '@/lib/foodDiscovery';
import { usePassport } from './FoodPassport';

const copy = [
  {
    lang: 'en',
    title: 'What are you craving?',
    all: 'For you',
    more: 'Next idea',
    find: 'Search listings',
    learn: 'Read about it',
    empty: 'You’ve tried every dish here.',
    why: ['From the Food Atlas', 'Similar to your saved or tried dishes', 'On your saved list'],
  },
  {
    lang: 'si',
    title: 'මොනවා කන්නද කැමති?',
    all: 'ඔබට',
    more: 'තවත් අදහසක්',
    find: 'සොයන්න',
    learn: 'වැඩි විස්තර',
    empty: 'ඔබ මේ සියල්ල රස බලා ඇත.',
    why: ['ආහාර එකතුවෙන්', 'ඔබ තෝරාගත් ආහාරවලට සමානයි', 'ඔබ සුරැකි ආහාරයක්'],
  },
  {
    lang: 'ta',
    title: 'என்ன சாப்பிட விரும்புகிறீர்கள்?',
    all: 'உங்களுக்கு',
    more: 'அடுத்த யோசனை',
    find: 'தேடுங்கள்',
    learn: 'மேலும் அறிய',
    empty: 'இவை அனைத்தையும் சுவைத்துவிட்டீர்கள்.',
    why: ['உணவுத் தொகுப்பிலிருந்து', 'நீங்கள் தேர்ந்தெடுத்த உணவுகளைப் போல', 'நீங்கள் சேமித்த உணவு'],
  },
];
export default function DishPicker({ dishes }: { dishes: DishChoice[] }) {
  const { entries, ready } = usePassport(),
    saved = useSavedPicks();
  const [language, setLanguage] = useState(0),
    [mood, setMood] = useState(''),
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
  const words = copy[language],
    trails = foodTrails(dishes);
  if (!trails.length) return null;
  const choices = suggestions(dishes, mood, saved, entries);
  const choice = choices[index % choices.length];
  return (
    <details>
      <summary>Pick a dish · සිංහල · தமிழ்</summary>
      <section className="mb-4 space-y-5 rounded-2xl bg-[#163929] p-5 text-[#f7f6eb] sm:p-8" lang={words.lang}>
        <div className="flex flex-wrap justify-between items-center gap-3">
          <h2 className="font-serif text-3xl sm:text-4xl">{words.title}</h2>
          <select
            aria-label="Language / භාෂාව / மொழி"
            value={language}
            onChange={(e) => setLanguage(Number(e.target.value))}
            className="min-h-11 rounded-lg bg-[#f7f6eb] px-3 text-[#163929]"
          >
            <option value={0}>English</option>
            <option value={1}>සිංහල</option>
            <option value={2}>தமிழ்</option>
          </select>
        </div>
        <div className="flex flex-wrap gap-2">
          {[{ id: '', labels: copy.map((w) => w.all) }, ...trails].map((m) => (
            <button
              key={m.id}
              aria-pressed={mood === m.id}
              onClick={() => {
                setMood(m.id);
                setIndex(0);
              }}
              className={
                'rounded-full border px-4 min-h-11 ' +
                (mood === m.id ? 'bg-[#c6ee76] border-transparent text-[#163929]' : 'border-white/40')
              }
            >
              {m.labels[language]}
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
                <p className="text-sm text-[#c6ee76]">
                  {words.why[choice.rank]} · {choice.menu.labels[language]}
                </p>
                <h3 className="my-2 text-2xl font-semibold">
                  {names[choice.dish.slug]?.[language - 1] || choice.dish.name}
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
