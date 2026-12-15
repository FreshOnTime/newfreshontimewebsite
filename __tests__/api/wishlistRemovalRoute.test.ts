import type { NextRequest } from 'next/server';
import { DELETE } from '@/app/api/wishlist/[productId]/route';
import prisma from '@/lib/prisma';

jest.mock('@/lib/auth', () => ({ requireAuth: (handler: unknown) => handler }));
jest.mock('@/lib/prisma', () => ({
  __esModule: true,
  default: {
    product: { findFirst: jest.fn() },
    wishlistItem: { deleteMany: jest.fn() },
  },
}));

const db = prisma as unknown as {
  product: { findFirst: jest.Mock };
  wishlistItem: { deleteMany: jest.Mock };
};
const request = (user: unknown = { mongoId: 'mongo-1', userId: 'user-1', role: 'customer' }) => ({
  user,
  headers: new Headers(),
}) as unknown as NextRequest;
const context = (productId: string) => ({ params: Promise.resolve({ productId }) });

beforeEach(() => {
  jest.clearAllMocks();
  db.wishlistItem.deleteMany.mockResolvedValue({ count: 1 });
});

describe('DELETE wishlist item', () => {
  it('requires a product identifier', async () => {
    const response = await DELETE(request(), context(''));
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ success: false, error: 'Product ID is required' });
    expect(db.product.findFirst).not.toHaveBeenCalled();
  });

  it('is idempotent for an unknown product but performs no write', async () => {
    db.product.findFirst.mockResolvedValue(null);

    const response = await DELETE(request(), context('missing-product'));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      success: true,
      message: 'Product removed from wishlist',
    });
    expect(db.product.findFirst).toHaveBeenCalledWith({
      where: { OR: [{ id: 'missing-product' }, { sku: 'missing-product' }, { slug: 'missing-product' }] },
      select: { id: true },
    });
    expect(db.wishlistItem.deleteMany).not.toHaveBeenCalled();
  });

  it('removes the resolved product from the authenticated account only', async () => {
    db.product.findFirst.mockResolvedValue({ id: 'product-1' });

    const response = await DELETE(request(), context('tomatoes'));
    expect(response.status).toBe(200);
    expect(db.wishlistItem.deleteMany).toHaveBeenCalledWith({
      where: { userId: 'mongo-1', productId: 'product-1' },
    });
  });

  it('reports a failed removal without exposing the database error', async () => {
    const log = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    try {
      db.product.findFirst.mockResolvedValue({ id: 'product-1' });
      db.wishlistItem.deleteMany.mockRejectedValue(new Error('connection refused'));

      const response = await DELETE(request(), context('product-1'));
      expect(response.status).toBe(500);
      expect(await response.json()).toEqual({
        success: false,
        error: 'Failed to remove from wishlist',
      });
    } finally {
      log.mockRestore();
    }
  });
});
