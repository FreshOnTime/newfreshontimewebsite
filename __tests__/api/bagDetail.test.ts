import type { NextRequest } from 'next/server';
import prisma from '@/lib/prisma';
import { GET, PUT, DELETE } from '@/app/api/bags/[id]/route';

jest.mock('@/lib/auth', () => ({ requireAuth: (handler: unknown) => handler }));
jest.mock('@/lib/prisma', () => ({
  __esModule: true,
  default: {
    bag: { findFirst: jest.fn(), update: jest.fn() },
    product: { findFirst: jest.fn() },
    bagItem: { deleteMany: jest.fn(), createMany: jest.fn() },
    $transaction: jest.fn(),
  },
}));

const db = prisma as unknown as {
  bag: { findFirst: jest.Mock; update: jest.Mock };
  product: { findFirst: jest.Mock };
  bagItem: { deleteMany: jest.Mock; createMany: jest.Mock };
  $transaction: jest.Mock;
};
const product = {
  id: 'p1',
  name: 'Tomatoes',
  sku: 'TOMATO',
  image: null,
  images: [],
  price: 19.99,
  discountPercentage: 15,
  archived: false,
  stockQty: 10,
  slug: 'tomato',
};
const bag = {
  id: 'bag1',
  name: 'Market bag',
  description: null,
  tags: ['weekly'],
  isActive: true,
  createdAt: new Date('2026-12-01T00:00:00.000Z'),
  updatedAt: new Date('2026-12-01T00:00:00.000Z'),
  items: [{ id: 'item1', quantity: 2, product }],
};
const context = { params: Promise.resolve({ id: 'bag1' }) };
const request = (body: unknown = {}) => ({
  url: 'https://freshpick.lk/api/bags/bag1',
  user: { userId: 'user-1', mongoId: 'user-1', role: 'customer' },
  json: async () => body,
}) as unknown as NextRequest;

describe('/api/bags/[id]', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    db.bag.findFirst.mockResolvedValue({ id: 'bag1' });
    db.bag.update.mockResolvedValue(bag);
    db.product.findFirst.mockResolvedValue(product);
    db.bagItem.deleteMany.mockResolvedValue({ count: 1 });
    db.bagItem.createMany.mockResolvedValue({ count: 1 });
    db.$transaction.mockImplementation(async (fn: (tx: unknown) => Promise<unknown>) =>
      fn({ bagItem: db.bagItem, bag: db.bag }));
  });

  it('returns only the owner’s bag with prices recalculated from the product catalogue', async () => {
    db.bag.findFirst.mockResolvedValue(bag);

    const response = await GET(request(), context);

    expect(response.status).toBe(200);
    expect(db.bag.findFirst).toHaveBeenCalledWith({
      where: { id: 'bag1', userId: 'user-1' },
      include: expect.any(Object),
    });
    expect(await response.json()).toMatchObject({
      success: true,
      data: {
        _id: 'bag1',
        name: 'Market bag',
        totalAmount: 33.98,
        items: [{ _id: 'item1', quantity: 2, price: 16.99, product: { _id: 'p1', price: 16.99 } }],
      },
    });
  });

  it('returns 404 for a bag the caller does not own', async () => {
    db.bag.findFirst.mockResolvedValue(null);

    const response = await GET(request(), context);

    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ error: 'Bag not found' });
  });

  it('returns 404 before validating items when the bag is missing on update', async () => {
    db.bag.findFirst.mockResolvedValue(null);

    const response = await PUT(request({ items: [{ productId: 'p1', quantity: 2 }] }), context);

    expect(response.status).toBe(404);
    expect(db.product.findFirst).not.toHaveBeenCalled();
    expect(db.$transaction).not.toHaveBeenCalled();
  });

  it('rejects non-positive or non-integer quantities before looking up products', async () => {
    const response = await PUT(request({ items: [{ productId: 'p1', quantity: 0 }] }), context);

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: 'Invalid item quantity' });
    expect(db.product.findFirst).not.toHaveBeenCalled();
  });

  it('replaces items using the current sale price and recalculated total', async () => {
    const response = await PUT(request({
      name: 'Updated bag',
      items: [{ productId: 'tomato', quantity: 2 }],
      tags: ['weekly'],
    }), context);

    expect(response.status).toBe(200);
    expect(db.product.findFirst).toHaveBeenCalledWith({
      where: { archived: false, OR: [{ id: 'tomato' }, { sku: 'tomato' }, { slug: 'tomato' }] },
    });
    expect(db.bagItem.deleteMany).toHaveBeenCalledWith({ where: { bagId: 'bag1' } });
    expect(db.bagItem.createMany).toHaveBeenCalledWith({
      data: [{ productId: 'p1', quantity: 2, price: 16.99, bagId: 'bag1' }],
    });
    expect(db.bag.update).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: 'bag1' },
      data: expect.objectContaining({ name: 'Updated bag', tags: ['weekly'], totalAmount: 33.98 }),
    }));
    expect(await response.json()).toMatchObject({ success: true, data: { totalAmount: 33.98 } });
  });

  it('rejects an item whose product is unavailable or has insufficient stock', async () => {
    db.product.findFirst.mockResolvedValue(null);

    const missing = await PUT(request({ items: [{ productId: 'gone', quantity: 1 }] }), context);
    expect(missing.status).toBe(400);
    expect(await missing.json()).toEqual({ error: 'Product with ID gone not found' });

    db.product.findFirst.mockResolvedValue({ ...product, stockQty: 1 });
    const short = await PUT(request({ items: [{ productId: 'p1', quantity: 2 }] }), context);
    expect(short.status).toBe(400);
    expect(await short.json()).toEqual({ error: 'Insufficient stock for product Tomatoes' });
    expect(db.$transaction).not.toHaveBeenCalled();
  });

  it('soft-deletes an owned bag and returns 404 for someone else’s bag', async () => {
    const response = await DELETE(request(), context);

    expect(response.status).toBe(200);
    expect(db.bag.update).toHaveBeenCalledWith({ where: { id: 'bag1' }, data: { isActive: false } });
    expect(await response.json()).toEqual({ success: true, message: 'Bag deleted successfully' });

    db.bag.findFirst.mockResolvedValue(null);
    const missing = await DELETE(request(), context);
    expect(missing.status).toBe(404);
  });
});
