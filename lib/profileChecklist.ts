import { resolveMakerContacts } from './makerContacts';

type Profile = Parameters<typeof resolveMakerContacts>[0] & {
  businessLogo?: string | null; businessCover?: string | null; makerBio?: string | null; makerTown?: string | null;
};

export const minimumPricedProducts = 3;

/** A profile is complete with a photo, a description, a town, a working contact and three priced products. */
export function profileChecklist(profile: Profile, items: readonly { price: unknown }[]) {
  const priced = items.filter(item => item.price !== null && item.price !== undefined && Number(String(item.price)) > 0).length;
  const checks = {
    photo: !!(profile.businessLogo || profile.businessCover),
    description: !!profile.makerBio?.trim(),
    town: !!profile.makerTown?.trim(),
    contact: Object.values(resolveMakerContacts(profile)).some(Boolean),
    products: items.length >= minimumPricedProducts,
    prices: priced >= minimumPricedProducts,
  };
  return { ...checks, complete: Object.values(checks).every(Boolean) };
}
export type ProfileChecklist = ReturnType<typeof profileChecklist>;

export const checklistSteps = [
  { key: 'photo', label: 'Add a logo or cover photo' },
  { key: 'products', label: 'Add at least three products' },
  { key: 'prices', label: 'Add their prices' },
  { key: 'description', label: 'Describe your business' },
] as const;
