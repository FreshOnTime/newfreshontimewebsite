import type { NextRequest } from 'next/server';
import prisma from '@/lib/prisma';
import { POST, PATCH } from '@/app/api/bags/[id]/items/route';

jest.mock('@/lib/auth', () => ({ requireAuth: (handler: unknown) => handler }));
jest.mock('@/lib/prisma', () => ({
  __esModule: true,
  default: {
    bag: { findFirst: jest.fn(), update: jest.fn() },
    product: { findFirst: jest.fn() },
    bagItem: { findUnique: jest.fn(), findMany: jest.fn(), upsert: jest.fn(), deleteMany: jest.fn() },
    $transaction: jest.fn(),
  },
}));

const db = prisma as unknown as {
  bag: { update: jest.Mock };
  product: { findFirst: jest.Mock };
  bagItem: { findUnique: jest.Mock; findMany: jest.Mock; upsert: jest.Mock; deleteMany: jest.Mock };
  $transaction: jest.Mock;
};
const product = {
  id: 'p1',
  sku: 'TOMATO',
  name: 'Tomatoes',
  slug: 'tomato',
  price: 19.99,
  discountPercentage: 15,
  stockQty: 10,
  archived: false,
  images: [],
};
const bag = {
  id: 'bag1',
  name: 'Market bag',
  description: null,
  tags: [],
  isActive: true,
  createdAt: new Date('2026-12-01T00:00:00.000Z'),
  updatedAt: new Date('2026-12-01T00:00:00.000Z'),
  items: [{ id: 'item1', quantity: 5, product }],
};
const context = { params: Promise.resolve({ id: 'bag1' }) };
const request = (body: unknown = {}, user: object | null = { userId: 'owner', role: 'customer' }) => ({
  url: 'https://freshpick.lk/api/bags/bag1/items?productId=p1',
  user: user ?? undefined,
  json: async () => body,
}) as unknown as NextRequest;

const lockedBag = () => ({
  $queryRaw: jest.fn().mockResolvedValue([{ id: 'bag1' }]),
  product: db.product,
  bagItem: db.bagItem,
  bag: db.bag,
});

describe('/api/bags/[id]/items authorization and mutation edges', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    db.product.findFirst.mockResolvedValue(product);
    db.bagItem.findUnique.mockResolvedValue(null);
    db.bagItem.findMany.mockResolvedValue([{ price: 16.99, quantity: 5 }]);
    db.bagItem.upsert.mockResolvedValue({});
    db.bagItem.deleteMany.mockResolvedValue({ count: 0 });
    db.bag.update.mockResolvedValue(bag);
    db.$transaction.mockImplementation(async (fn: (tx: unknown) => Promise<unknown>) => fn(lockedBag()));
  });

  it('returns 401 when the routed request carries no verified user', async () => {
    const response = await POST(request({ productId: 'p1', quantity: 1 }, null), context);

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: 'Authentication required' });
    expect(db.$transaction).not.toHaveBeenCalled();
  });

  it('rejects a missing or oversized product reference before locking the bag', async () => {
    const missing = await POST(request({ quantity: 1 }), context);
    expect(missing.status).toBe(400);
    expect(await missing.json()).toEqual({ error: 'Product ID is required' });

    const oversized = await POST(request({ productId: 'x'.repeat(201), quantity: 1 }), context);
    expect(oversized.status).toBe(400);
    expect(db.$transaction).not.toHaveBeenCalled();
  });

  it('returns 404 without touching the catalogue when the locked bag is not owned by the caller', async () => {
    db.$transaction.mockImplementation(async (fn: (tx: unknown) => Promise<unknown>) =>
      fn({ ...lockedBag(), $queryRaw: jest.fn().mockResolvedValue([]) }));

    const response = await POST(request({ productId: 'p1', quantity: 1 }), context);

    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ error: 'Bag not found' });
    expect(db.product.findFirst).not.toHaveBeenCalled();
    expect(db.bagItem.upsert).not.toHaveBeenCalled();
  });

  it('returns 404 when the product is unavailable', async () => {
    db.product.findFirst.mockResolvedValue(null);

    const response = await POST(request({ productId: 'archived', quantity: 1 }), context);

    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ error: 'Product not found' });
    expect(db.bagItem.upsert).not.toHaveBeenCalled();
  });

  it('sets an exact quantity on PATCH and returns the repriced bag', async () => {
    const response = await PATCH(request({ productId: 'p1', quantity: 5 }), context);

    expect(response.status).toBe(200);
    expect(db.bagItem.upsert).toHaveBeenCalledWith({
      where: { bagId_productId: { bagId: 'bag1', productId: 'p1' } },
      update: { quantity: 5, price: 16.99 },
      create: { bagId: 'bag1', productId: 'p1', quantity: 5, price: 16.99 },
    });
    expect(db.bag.update).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: 'bag1' },
      data: { totalAmount: 84.95 },
    }));
    expect(await response.json()).toMatchObject({
      success: true,
      data: { totalAmount: 84.95, items: [{ quantity: 5, price: 16.99 }] },
    });
  });
});
