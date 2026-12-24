import { z } from 'zod';

/** What a business sells. 'both' is the default and does not restrict anything. */
export const offeringModels = ['products', 'services', 'both'] as const;
export type OfferingModel = (typeof offeringModels)[number];
export const offeringModelLabels: Record<OfferingModel, string> = {
  products: 'Products',
  services: 'Services only',
  both: 'Products and services',
};
export const offeringModelHints: Record<OfferingModel, string> = {
  products: 'You sell items customers can choose, such as food, groceries or a menu.',
  services: 'Customers contact you for work such as event catering or classes. Your page has no product list.',
  both: 'You sell items and also take on work such as catering or workshops.',
};
export const servicesOnlyMessage = 'This business offers services only. Change what the business offers before adding products.';

/** Service-only businesses never have public products. Every product write must check this. */
export function sellsProducts(business: { offeringModel?: string | null }) {
  return business.offeringModel !== 'services';
}

export const serviceLabels = z.array(
  z.string().trim().min(2).max(60).regex(/^[\p{L}\p{N}][\p{L}\p{N}\p{M} &+.,'’()/-]*$/u, 'Use short service names without links or symbols'),
).max(8, 'List up to eight services').transform(labels => labels.filter((label, index) => labels.findIndex(other => other.toLowerCase() === label.toLowerCase()) === index));
