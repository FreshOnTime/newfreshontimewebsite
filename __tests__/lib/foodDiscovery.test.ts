import {
  suggestions,
  completedDishTrail,
  foodTrails,
  menus,
  atlasHref,
  dishTerm,
  names,
} from '@/lib/foodDiscovery';
import { nationwideArea } from '@/lib/foodDepartments';
import { matchDishes } from '@/lib/foodAtlas';
import { combinePassports, passportMutation } from '@/lib/passportSync';
import { foodIntent } from '@/lib/foodIntent';

const dishes = ['hoppers', 'kiribath', 'kottu', 'kokis', 'kavum'].map((slug) => ({
  slug,
  name: slug,
  search: slug,
}));
const pick = (slug: string) => ({ href: atlasHref(slug) });
const entry = { ...pick('kokis'), title: 'Kokis', date: '2026-01-05T00:00:00.000Z', note: 'Crispy' };

it('only offers published stops, prioritizes saved dishes and never repeats a stamp', () => {
  expect(foodTrails(dishes).map((t) => t.id)).toEqual(['breakfast', 'savoury', 'new-year']);
  const picks = suggestions(dishes, '', [pick('kottu'), pick('kokis')], [pick('kokis')]);
  expect(picks.map((p) => p.dish.slug)).toEqual(['kottu', 'kavum', 'hoppers', 'kiribath']);
  expect(suggestions(dishes, 'savoury', [], [pick('kottu')])).toEqual([]);
  expect(suggestions(dishes, 'breakfast', [], []).map((p) => p.dish.slug)).toEqual(['hoppers', 'kiribath']);
});
it('attributes completion only to a stamp on the completed trail', () => {
  const entries = menus[0].slugs.map(pick);
  expect(completedDishTrail(entries[0].href, entries)).toBe(true);
  expect(completedDishTrail('/makers/test', entries)).toBe(false);
  expect(completedDishTrail(entries[0].href, entries.slice(1))).toBe(false);
});
it('recognises Sinhala and Tamil dishes and towns while leaving unknown queries alone', () => {
  for (const slug of menus.flatMap((m) => m.slugs)) {
    for (const name of names[slug]) expect(dishTerm(name)).toBe(slug.replaceAll('-', ' '));
  }
  expect(matchDishes('ආප්ප').some((d) => d.slug === 'hoppers')).toBe(true);
  expect(dishTerm('කෑම')).toBe('කෑම');
  expect(nationwideArea('கொழும்பு')).toBe('Colombo');
  expect(nationwideArea(foodIntent('පිට්ටු in ගාල්ල').area)).toBe('Galle');
});
it('preserves a unique note, resolves conflicting notes explicitly and does not truncate', () => {
  const other = { ...entry, note: 'Sweet' };
  expect(combinePassports([entry], [other], true)).toEqual({ entries: [entry], conflicts: 1 });
  expect(combinePassports([entry], [other], false).entries).toEqual([other]);
  expect(combinePassports([entry], [{ ...entry, note: '' }], false).entries).toEqual([entry]);
  const many = Array.from({ length: 200 }, (_, i) => ({ ...entry, href: '/makers/m' + i }));
  expect(combinePassports(many, [entry], true).entries).toHaveLength(201);
});
it('rejects invalid, duplicate, oversized or foreign Passport records', () => {
  const save = { action: 'save', version: null, accountId: 'owner' };
  const valid = (entries: unknown[]) => passportMutation.safeParse({ ...save, entries }).success;
  expect(valid([entry])).toBe(true);
  expect(valid([entry, entry])).toBe(false);
  for (const change of [
    { note: 'x'.repeat(301) },
    { date: 'yesterday' },
    { href: '//example.com' },
    { userId: 'other' },
  ])
    expect(valid([{ ...entry, ...change }])).toBe(false);
  expect(valid(Array.from({ length: 201 }, (_, i) => ({ ...entry, href: '/makers/m' + i })))).toBe(false);
});
