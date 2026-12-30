/**
 * The photograph that opens each page. One list, so that every page has its own picture
 * and nobody has to search the site to see whether one is already taken.
 * `__tests__/lib/pagePhotos.test.ts` fails when a photo is missing or used for two pages.
 */
export const pagePhotos = {
  about: '/images/about/everyday-kitchen.webp',
  archive: '/images/categories/greens-herbs.webp',
  askFreshpick: '/images/editorial/tea.webp',
  businessOfTheWeek: '/images/listings/coffee-6.webp',
  colombo: '/images/editorial/cafe.webp',
  contact: '/images/editorial/dining.webp',
  discover: '/images/home/fresh-market-hero.webp',
  drops: '/images/editorial/fish-buns.webp',
  eatDrink: '/images/editorial/rice-and-curry.webp',
  experiences: '/images/editorial/gathering.webp',
  forBusinesses: '/images/editorial/kitchen.webp',
  foodAtlas: '/images/editorial/mackerel.webp',
  foodFeed: '/images/categories/cooked-food.webp',
  foodGuide: '/images/editorial/kottu.webp',
  foodPrices: '/images/editorial/grocer.webp',
  foodProducts: '/images/home/market-pantry.webp',
  foodResources: '/images/categories/pantry-staples.webp',
  fresh: '/images/home/market-produce-box.webp',
  garden: '/images/producers/home-garden.webp',
  gifting: '/images/editorial/sweet-plate.webp',
  guestQuotes: '/images/listings/restaurant-4.webp',
  guides: '/images/editorial/pantry.webp',
  ingredients: '/images/editorial/pepper-mortar.webp',
  inSeason: '/images/editorial/fruit.webp',
  howItWorks: '/images/editorial/restaurant-kitchen.webp',
  join: '/images/listings/bakery-3.webp',
  kitchen: '/images/editorial/recipe-ingredients.webp',
  live: '/images/editorial/truck.webp',
  makers: '/images/editorial/hands-at-work.webp',
  newsletter: '/images/auth/market-still-life.webp',
  priceExplorer: '/images/editorial/market.webp',
  trade: '/images/home/produce-basket.webp',
  traditions: '/images/editorial/kitchen-basket.webp',
  weekend: '/images/categories/fruits.webp',
} as const;

const e = (name: string) => `/images/editorial/${name}.webp`;

/** Only dishes the picture really shows. Every other dish page opens with type alone. */
const dishPhotos: Record<string, { src: string; alt: string }> = {
  kottu: { src: e('kottu'), alt: 'A plate of chopped kottu roti with curry sauce, illustration' },
  hoppers: { src: e('egg-hopper'), alt: 'An egg hopper with sambol, illustration' },
  kokis: { src: e('sweet-plate'), alt: 'A plate of Sri Lankan sweets with kokis, illustration' },
  kavum: { src: e('sweet-plate'), alt: 'A plate of Sri Lankan sweets with kavum, illustration' },
  'kalu-dodol': { src: e('sweet-plate'), alt: 'A plate of Sri Lankan sweets with kalu dodol, illustration' },
};
export const dishPhoto = (slug: string) => dishPhotos[slug];

/** The first subject found in a guide's address gives its picture. A guide about something we have no picture of gets none. */
const guidePhotos: [RegExp, string, string][] = [
  [/garden|compost|grow-|mulching/, pagePhotos.garden, 'A kitchen garden with greens and aubergines, illustration'],
  [/sweet|dodol|kokis|kavum/, pagePhotos.gifting, 'Kokis, kalu dodol and kavum on a plate, illustration'],
  [/hopper|breakfast-ideas/, e('egg-hopper'), 'An egg hopper with sambol, illustration'],
  [/fruit|juice/, pagePhotos.inSeason, 'A basket of tropical fruit, illustration'],
  [/coconut|sambol|dhal|lentil|pulse/, pagePhotos.foodProducts, 'Coconut, lentils and whole spices, illustration'],
  [/fish/, pagePhotos.foodAtlas, 'Fresh mackerel, illustration'],
  [/street-food/, pagePhotos.foodGuide, 'A plate of kottu roti, illustration'],
  [/rice-curry|rice-and-curry/, pagePhotos.eatDrink, 'A plate of rice and curry, illustration'],
  [/rice|kiribath/, pagePhotos.foodFeed, 'A bowl of rice with dried chillies'],
  [/farms/, e('sri-lankan-fields'), 'Cultivated fields in the Sri Lankan hills'],
  [/grocer|label|price/, pagePhotos.priceExplorer, 'Vegetables on market shelves'],
  [/vegetable/, pagePhotos.fresh, 'A box of fresh vegetables, illustration'],
  [/tea-table/, pagePhotos.askFreshpick, 'A glass of milk tea with biscuits, illustration'],
  [/buffet|festive/, pagePhotos.experiences, 'A long table set for a meal'],
  [/kitchen|meal|lunch|snack/, pagePhotos.about, 'Vegetables and fruit on a kitchen worktop, illustration'],
];
export function guidePhoto(slug: string) {
  const found = guidePhotos.find(([subject]) => subject.test(slug));
  return found && { src: found[1], alt: found[2] };
}

const traditionPhotos: Record<string, { src: string; alt: string }> = {
  'avurudu-food-traditions': { src: pagePhotos.gifting, alt: 'A plate of Sri Lankan sweets, illustration' },
  'rice-and-curry-table': { src: pagePhotos.eatDrink, alt: 'A plate of rice and curry, illustration' },
  'hoppers-and-string-hoppers': { src: e('egg-hopper'), alt: 'An egg hopper with sambol, illustration' },
  'traditional-grains-and-yams': { src: pagePhotos.foodResources, alt: 'Bowls of grains and pulses' },
};
export const traditionPhoto = (slug: string) => traditionPhotos[slug];
