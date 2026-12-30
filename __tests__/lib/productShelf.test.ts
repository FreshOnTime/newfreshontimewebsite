const groupBy = jest.fn();
jest.mock('next/cache', () => ({ unstable_cache: (fn: unknown) => fn }));
jest.mock('@/lib/prisma', () => ({ __esModule: true, default: { makerItem: { groupBy } } }));
import { enoughProducts, menuMinimum, productsInMenu } from '@/lib/productShelf';
import { mobileShortcuts } from '@/components/layout/BottomNav';

const shelf = (...counts: number[]) => groupBy.mockResolvedValueOnce(counts.map((n, i) => ({ supplierId: 's' + i, _count: { _all: n } })));

it('needs both enough products and enough sellers', () => {
  expect(enoughProducts(menuMinimum.products, menuMinimum.sellers)).toBe(true);
  expect(enoughProducts(menuMinimum.products - 1, menuMinimum.sellers)).toBe(false);
  expect(enoughProducts(100, menuMinimum.sellers - 1)).toBe(false);
});
it('counts published products by seller, and stays out of the menu when the count fails', async () => {
  shelf(3); await expect(productsInMenu()).resolves.toBe(false);
  shelf(4, 4, 4, 4, 4); await expect(productsInMenu()).resolves.toBe(true);
  groupBy.mockRejectedValueOnce(new Error('offline')); await expect(productsInMenu()).resolves.toBe(false);
  expect(groupBy.mock.calls[0][0].where).toMatchObject({ published: true, moderationBlocked: false });
});
it('always offers five phone shortcuts, with places to eat in place of a thin shelf', () => {
  const hrefs = (ready: boolean) => mobileShortcuts(ready).map(link => link.href);
  expect(hrefs(false)).toEqual(['/', '/discover', '/eat-drink', '/saved', '/dashboard']);
  expect(hrefs(true)).toEqual(['/', '/discover', '/food-products', '/saved', '/dashboard']);
});
