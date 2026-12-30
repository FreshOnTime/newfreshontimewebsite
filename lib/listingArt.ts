/**
 * Cover artwork for listings without a photograph of their own.
 *
 * A listing's category picks a pool of licensed illustrative images; its ID picks one of them.
 * A group of cards steps along the pool when a neighbour already shows that image. The line
 * illustration is the cover when a category has no photographs.
 * None of it shows the business itself, and photographs are labelled "Illustrative image".
 * Sources and licences: public/images/listings/CREDITS.md.
 */
export const artCategories = [
  'coffee', 'bakery', 'cake', 'restaurant', 'grocery', 'catering', 'juice', 'dessert', 'pantry', 'tea', 'truck', 'other',
] as const;
export type ArtCategory = typeof artCategories[number];

/** Number of `/images/listings/<category>-<n>.webp` files for each category. */
export const artPhotoCounts: Record<ArtCategory, number> = {
  coffee: 8, bakery: 5, cake: 4, restaurant: 5, grocery: 4, catering: 4,
  juice: 3, dessert: 4, pantry: 3, tea: 1, truck: 1, other: 3,
};

type Subject = { name: string; category?: string | null; businessType?: string | null; description?: string | null };

const byCategory: Record<string, ArtCategory> = {
  'Café': 'coffee', 'Café / mobile coffee': 'coffee', 'Coffee': 'coffee',
  'Bakery': 'bakery', 'Home bakery': 'bakery', 'Restaurant': 'restaurant',
  'Grocery': 'grocery', 'Produce': 'grocery', 'Grower': 'grocery',
  'Grazing / catering': 'catering', 'Home catering': 'catering',
  'Tea': 'tea', 'Craft beverage': 'juice', 'Chocolate': 'dessert', 'Food gifts': 'dessert', 'Gift hampers': 'dessert',
  'Food truck': 'truck', 'Pop-up': 'truck',
  'Pantry goods': 'pantry', 'Specialty food': 'pantry', 'Nut butter': 'pantry', 'Dairy & eggs': 'pantry', 'Home kitchen': 'pantry',
};
const byType: Record<string, ArtCategory> = {
  cafe: 'coffee', bakery: 'bakery', restaurant: 'restaurant', grocery: 'grocery', farm: 'grocery',
  caterer: 'catering', mobile_food: 'truck', food_brand: 'pantry', maker: 'pantry', gift_creator: 'dessert',
};

export function artCategory({ name, category, businessType, description }: Subject): ArtCategory {
  // What a business calls itself is the strongest signal.
  if (/juice|smoothie/i.test(name)) return 'juice';
  if (/gelat|ice[ -]?cream|dessert|creamery|\bsweets\b/i.test(name)) return 'dessert';
  if (/\bcakes?\b|cakery|cupcake/i.test(name)) return 'cake';
  const found = (category && byCategory[category]) || (businessType && byType[businessType]) || 'other';
  const text = description ?? '';
  if (found === 'bakery' && /^\W*(custom |celebration |layer )?cakes?\b/i.test(text)) return 'cake';
  if (found === 'pantry' && /gelato|sorbet|ice[ -]?cream|dessert|sweets|chocolat/i.test(text)) return 'dessert';
  return found;
}

/** FNV-1a with a final mix: small, stable across servers and browsers, and even for small pools. */
export function artHash(value: string) {
  let hash = 0x811c9dc5;
  for (let i = 0; i < value.length; i++) hash = Math.imul(hash ^ value.charCodeAt(i), 0x01000193);
  hash = Math.imul(hash ^ (hash >>> 16), 0x85ebca6b);
  hash = Math.imul(hash ^ (hash >>> 13), 0xc2b2ae35);
  return (hash ^ (hash >>> 16)) >>> 0;
}

export type ListingArt = {
  category: ArtCategory;
  /** Set when this listing gets an illustrative photograph; otherwise the line illustration is the cover. */
  photo?: string;
  /** Which of the illustration layouts sits behind the image. */
  layout: 0 | 1 | 2;
};

export function listingArt(id: string, category: ArtCategory, counts: Record<ArtCategory, number> = artPhotoCounts): ListingArt {
  const hash = artHash(id);
  const photos = counts[category];
  const choice = photos ? hash % photos : 0;
  return {
    category,
    photo: choice < photos ? `/images/listings/${category}-${choice + 1}.webp` : undefined,
    layout: (Math.floor(hash / 16) % 3) as 0 | 1 | 2,
  };
}

/** The photograph for each listing in a group of cards. A picture returns only once its category has shown all the others. */
export function spreadPhotos(listings: { id: string; art: ArtCategory; cover?: unknown }[], counts: Record<ArtCategory, number> = artPhotoCounts) {
  const shown: Partial<Record<ArtCategory, Set<number>>> = {};
  return listings.map(({ id, art, cover }) => {
    const total = counts[art];
    if (cover || !total) return undefined;
    let used = shown[art] ??= new Set();
    if (used.size === total) used = shown[art] = new Set();
    let choice = artHash(id) % total;
    while (used.has(choice)) choice = (choice + 1) % total;
    used.add(choice);
    return `/images/listings/${art}-${choice + 1}.webp`;
  });
}
