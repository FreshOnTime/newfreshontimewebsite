jest.mock('server-only', () => ({}), { virtual: true });

const mockPrisma = {
  order: { findMany: jest.fn() },
  wishlistItem: { findMany: jest.fn() },
  bag: { findMany: jest.fn() },
  product: { findMany: jest.fn() },
  orderItem: { findMany: jest.fn() },
};
jest.mock('@/lib/prisma', () => ({ __esModule: true, default: mockPrisma }));

import {
  getPersonalizedRecommendations,
  getSmartBasket,
  getTasteProfile,
  getTrendingProducts,
} from '@/lib/intelligence/tasteGraph';

const DAY = 86_400_000;
const NOW = Date.parse('2026-12-12T00:00:00Z');
const date = (daysAgo: number) => new Date(NOW - daysAgo * DAY);

type CardOptions = { featured?: boolean; stock?: number; category?: { name: string; slug: string } | null };

function card(id: string, options: CardOptions = {}) {
  return {
    id,
    name: id,
    sku: id,
    description: null,
    price: 100,
    discountPercentage: 0,
    stockQty: options.stock ?? 5,
    image: null,
    images: [] as string[],
    isBundle: false,
    tags: [] as string[],
    isFeatured: options.featured ?? false,
    category: options.category ?? null,
  };
}

beforeEach(() => {
  jest.clearAllMocks();
  jest.spyOn(Date, 'now').mockReturnValue(NOW);
  mockPrisma.order.findMany.mockResolvedValue([]);
  mockPrisma.wishlistItem.findMany.mockResolvedValue([]);
  mockPrisma.bag.findMany.mockResolvedValue([]);
  mockPrisma.product.findMany.mockResolvedValue([]);
  mockPrisma.orderItem.findMany.mockResolvedValue([]);
});

afterEach(() => {
  jest.restoreAllMocks();
});

it('weights orders above wishlist and bag signals when profiling taste', async () => {
  const produce = { id: 'p1', name: 'Tomatoes', tags: ['Fresh', '  Local '], category: { name: 'Produce', slug: 'produce' } };
  const bakery = { id: 'p2', name: 'Bread', tags: ['Baked'], category: { name: 'Bakery', slug: 'bakery' } };
  mockPrisma.order.findMany.mockResolvedValue([{
    createdAt: date(0),
    items: [{ qty: 2, product: produce }, { qty: 1, product: bakery }],
  }]);
  mockPrisma.wishlistItem.findMany.mockResolvedValue([{ product: produce }]);
  mockPrisma.bag.findMany.mockResolvedValue([{ items: [{ quantity: 1, product: produce }] }]);

  const profile = await getTasteProfile('u1');

  expect(profile.signalCount).toBe(4);
  expect(profile.confidence).toBe(55);
  expect(profile.topCategories.map(item => [item.key, item.score, item.normalized])).toEqual([
    ['produce', 13.6, 100],
    ['bakery', 5, 37],
  ]);
  expect(profile.topTags.map(item => [item.key, item.score])).toEqual([
    ['fresh', 9.79],
    ['local', 9.79],
    ['baked', 3.6],
  ]);
  expect(mockPrisma.order.findMany).toHaveBeenCalledWith(expect.objectContaining({
    where: {
      customerId: 'u1',
      status: { in: ['confirmed', 'processing', 'shipped', 'delivered'] },
      createdAt: { gte: date(180) },
    },
    take: 50,
  }));
});

it('surfaces only repeated, in-stock purchases whose interval is due', async () => {
  mockPrisma.order.findMany.mockResolvedValue([
    {
      createdAt: date(20),
      items: [
        { qty: 2, productId: 'p1', product: card('p1') },
        { qty: 1, productId: 'p2', product: card('p2') },
        { qty: 1, productId: 'p3', product: card('p3', { stock: 0 }) },
      ],
    },
    {
      createdAt: date(10),
      items: [
        { qty: 1, productId: 'p1', product: card('p1') },
        { qty: 1, productId: 'p3', product: card('p3', { stock: 0 }) },
      ],
    },
  ]);

  const candidates = await getSmartBasket('u1');

  expect(candidates).toHaveLength(1);
  expect(candidates[0]).toMatchObject({
    purchaseCount: 2,
    averageIntervalDays: 10,
    daysSinceLastPurchase: 10,
    dueInDays: 0,
    dueScore: 1,
    confidence: 62,
  });
  expect(candidates[0].product._id).toBe('p1');
  expect(mockPrisma.order.findMany).toHaveBeenCalledWith(expect.objectContaining({
    where: { customerId: 'u1', status: 'delivered', createdAt: { gte: date(365) } },
    orderBy: { createdAt: 'asc' },
    take: 80,
  }));
});

it('clamps recommendation limits and explains an unpersonalized pick as catalogue-only', async () => {
  mockPrisma.product.findMany.mockResolvedValue([card('featured', { featured: true }), card('plain')]);

  const recommendations = await getPersonalizedRecommendations('u1', 0);

  expect(recommendations).toHaveLength(1);
  expect(recommendations[0]).toMatchObject({
    score: 0.08,
    reason: 'A fresh catalogue pick',
    product: { _id: 'featured' },
  });
  expect(mockPrisma.product.findMany).toHaveBeenCalledWith(expect.objectContaining({
    where: { archived: false, stockQty: { gt: 0 } },
    orderBy: [{ isFeatured: 'desc' }, { createdAt: 'desc' }],
    take: 120,
  }));
});

it('groups trending sales by product and caps the requested limit', async () => {
  mockPrisma.orderItem.findMany.mockResolvedValue([
    { qty: 2, productId: 'p1', product: card('p1') },
    { qty: 3, productId: 'p1', product: card('p1') },
    { qty: 1, productId: 'p2', product: card('p2') },
  ]);

  const rows = await getTrendingProducts(99);

  expect(rows.map(row => [row.product._id, row.units])).toEqual([['p1', 5], ['p2', 1]]);
  expect(mockPrisma.orderItem.findMany).toHaveBeenCalledWith(expect.objectContaining({
    where: {
      order: {
        status: { in: ['confirmed', 'processing', 'shipped', 'delivered'] },
        createdAt: { gte: date(30) },
      },
      product: { archived: false, stockQty: { gt: 0 } },
    },
    take: 1200,
  }));
});
