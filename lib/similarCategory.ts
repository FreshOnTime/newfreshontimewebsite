/** What "more like this" means for a business, in both tables, and where to see the rest. */
import { coffeeShopCategories } from './requestOptions';
import type { BusinessType } from './businessTypes';

const groups: Partial<Record<BusinessType, { title: string; slug: string; categories: string[] }>> = {
  cafe: { title: 'More coffee shops', slug: 'coffee-cafes', categories: coffeeShopCategories },
  bakery: { title: 'More bakeries', slug: 'bakeries', categories: ['Bakery', 'Home bakery'] },
  restaurant: { title: 'More restaurants', slug: 'restaurants', categories: ['Restaurant'] },
  caterer: { title: 'More caterers', slug: 'caterers', categories: ['Home catering', 'Grazing / catering'] },
  grocery: { title: 'More grocery & speciality stores', slug: 'groceries', categories: ['Grocery'] },
  farm: { title: 'More farms and growers', slug: 'farms', categories: ['Produce', 'Grower', 'Dairy & eggs'] },
  mobile_food: { title: 'More food trucks and pop-ups', slug: 'mobile-food', categories: ['Food truck', 'Pop-up'] },
};

/** `category` is an independent listing's own category, when there is one. */
export function similarListings(type: BusinessType | string | null | undefined, category?: string) {
  const group = groups[type as BusinessType];
  if (group) return {
    title: group.title, href: '/explore/' + group.slug,
    where: { suppliers: { businessType: type as string }, prospects: { category: { in: group.categories } } },
  };
  // Other types are too broad to compare across tables, so stay within the same category or type.
  return {
    title: 'Similar businesses', href: '/discover',
    where: {
      suppliers: category ? { id: { in: [] as string[] } } : { businessType: (type as string) || 'other' },
      prospects: { category: category ?? { in: [] as string[] } },
    },
  };
}
