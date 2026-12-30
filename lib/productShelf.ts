import { unstable_cache } from 'next/cache';
import type { Prisma } from '@prisma/client';
import prisma from '@/lib/prisma';
import { makerKinds, publicMakerWhere } from '@/lib/makers';
import { venueOnlyTypes } from '@/lib/businessTypes';

/** Products joins the main menu once there is enough to browse. The page itself is always online. */
export const menuMinimum = { products: 20, sellers: 5 } as const;
export const enoughProducts = (products: number, sellers: number) =>
  products >= menuMinimum.products && sellers >= menuMinimum.sellers;

const shelfWhere: Prisma.MakerItemWhereInput = {
  published: true, moderationBlocked: false, kind: { in: [...makerKinds] },
  supplier: { ...publicMakerWhere, businessType: { notIn: [...venueOnlyTypes] } },
};
const countShelf = unstable_cache(async () => {
  const sellers = await prisma.makerItem.groupBy({ by: ['supplierId'], where: shelfWhere, _count: { _all: true } });
  return { products: sellers.reduce((sum, seller) => sum + seller._count._all, 0), sellers: sellers.length };
}, ['product-shelf-v1'], { revalidate: 3600 });

export async function productsInMenu() {
  try {
    const { products, sellers } = await countShelf();
    return enoughProducts(products, sellers);
  } catch {
    // Without a count the menu shows places to eat, which always has something in it.
    return false;
  }
}
