// These are reading paths through existing editorial content. A link is shown
// only when the corresponding entry is still published.
export const guidePath = '/food-guide';
export const guideTitle = 'Sri Lanka Food Guide | What to Eat & Where to Start';
export const guideDescription =
  'Plan a day of eating in Sri Lanka, from hoppers to kottu. Learn local dish names, compare curries and follow a breakfast trail in Colombo.';

const meals = [
  {
    title: 'Breakfast',
    question: 'Hoppers or string hoppers?',
    answer:
      'Ask for a plain hopper if you like a crisp edge and a soft centre. For something to soak up curry, try string hoppers. They come in small, steamed nests of rice noodles.',
    dishes: ['hoppers', 'string-hoppers'],
    guides: ['hoppers-vs-string-hoppers', 'plain-vs-egg-hoppers'],
  },
  {
    title: 'Lunch',
    question: 'What comes with rice and curry?',
    answer:
      'The sides change from kitchen to kitchen. Ask which curries come with the rice and look for parippu, a lentil curry. If you eat vegetarian, ask whether the sambol contains dried fish.',
    dishes: ['parippu', 'pol-sambol'],
    guides: ['vegetarian-rice-curry-order', 'lamprais-vs-rice-curry'],
  },
  {
    title: 'Evening',
    question: 'What should I order at a kottu stall?',
    answer:
      'Kottu is chopped flatbread tossed on a hot griddle. Ask which fillings are available and how much chilli goes in. If you want a side to share, check the portion size before ordering for the table.',
    dishes: ['kottu'],
    guides: ['sri-lankan-street-food-first-visit'],
  },
];

export const mealSlugs = (kind: 'dish' | 'guide') =>
  meals.flatMap((m) => (kind === 'guide' ? m.guides : m.dishes));
export type GuideEntry = { kind: string; slug: string; title: string };
export function mealReading(rows: readonly GuideEntry[]) {
  const published = new Map(rows.map((row) => [row.kind + '/' + row.slug, row]));
  function links(kind: 'guide' | 'dish', slugs: string[]) {
    return slugs.flatMap((slug) => {
      const row = published.get(kind + '/' + slug);
      return row ? [{ name: row.title, slug, path: (kind === 'dish' ? '/food-atlas/' : '/guides/') + slug }] : [];
    });
  }
  return meals.map((m) => ({ ...m, dishes: links('dish', m.dishes), guides: links('guide', m.guides) }));
}

// Keep links close to the decision the reader is making. The same guide
// can serve more than one purpose, such as buying fruit and packing lunch.
const topics = [
  ['school-snack-planning', 'safe-packed-lunch', 'whole-vs-cut-fruit', 'healthy-office-snack-box'],
  [
    'whole-vs-cut-fruit',
    'fruit-snack-preparation',
    'bottled-juice-vs-whole-fruit',
    'fresh-vegetables-fruit-colombo',
  ],
  ['red-vs-white-rice', 'cook-sri-lankan-rice-and-curry', 'vegetarian-rice-curry-order', 'lamprais-vs-rice-curry'],
  ['sri-lankan-breakfast-ideas', 'hoppers-vs-string-hoppers', 'plain-vs-egg-hoppers', 'family-breakfast-pittu'],
  ['fresh-pol-sambol', 'pol-sambol-vs-dhal', 'parippu-coconut-dhal', 'vegetable-dhal-lunch'],
  ['sri-lankan-street-food-first-visit', 'vegetarian-rice-curry-order', 'southern-fish-curry-guide'],
  ['sri-lankan-festive-sweets-guide', 'kokis-vs-kavum', 'aluwa-vs-kalu-dodol', 'tea-table-portion-planning'],
];
export function readingSuggestions(slug: string) {
  const matches = topics.filter((group) => group.includes(slug));
  return [...new Set(matches.flatMap((group) => group.filter((item) => item !== slug)))];
}
