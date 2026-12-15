import { mealReading, mealSlugs, readingSuggestions } from '@/lib/foodGuide';

it('keeps meals in reading order even when the CMS returns a different order', () => {
  const meals = mealReading([
    { kind: 'dish', slug: 'string-hoppers', title: 'String hoppers' },
    { kind: 'dish', slug: 'hoppers', title: 'Hoppers' },
    { kind: 'guide', slug: 'hoppers-vs-string-hoppers', title: 'A comparison' },
    { kind: 'event', slug: 'kottu', title: 'An event' },
  ]);
  expect(meals[0].dishes.map(d => d.path)).toEqual(['/food-atlas/hoppers', '/food-atlas/string-hoppers']);
  expect(meals[0].guides).toEqual([
    { slug: 'hoppers-vs-string-hoppers', name: 'A comparison', path: '/guides/hoppers-vs-string-hoppers' },
  ]);
  expect(meals[2].dishes).toEqual([]);
  expect(mealReading([]).flatMap(m => [...m.dishes, ...m.guides])).toEqual([]);
});

it('does not duplicate entries in the guide collection', () => {
  for (const kind of ['guide', 'dish'] as const) {
    const slugs = mealSlugs(kind);
    expect(new Set(slugs).size).toBe(slugs.length);
  }
});

it.each([
  ['cook-sri-lankan-rice-and-curry', 'red-vs-white-rice'],
  ['fruit-snack-preparation', 'whole-vs-cut-fruit'],
  ['healthy-office-snack-box', 'school-snack-planning'],
  ['school-snack-planning', 'safe-packed-lunch'],
])('connects %s to %s without duplicating or self-linking', (slug, related) => {
  const suggestions = readingSuggestions(slug);
  expect(suggestions.slice(0, 3)).toContain(related);
  expect(suggestions).not.toContain(slug);
  expect(new Set(suggestions).size).toBe(suggestions.length);
  expect(readingSuggestions('unknown')).toEqual([]);
});
