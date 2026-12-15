import type { NextRequest } from 'next/server';
import { GET, PUT, DELETE } from '@/app/api/admin/products/[id]/route';
import { logAuditAction } from '@/lib/middleware/adminAuth';
import prisma from '@/lib/prisma';
import { revalidateTag } from 'next/cache';

jest.mock('@/lib/middleware/adminAuth', () => ({
  requireAdmin: (handler: unknown) => handler,
  logAuditAction: jest.fn(),
}));
jest.mock('next/cache', () => ({ revalidateTag: jest.fn() }));
jest.mock('@/lib/prisma', () => ({
  __esModule: true,
  default: { product: { findUnique: jest.fn(), update: jest.fn(), delete: jest.fn() } },
}));

const db = prisma as unknown as {
  product: { findUnique: jest.Mock; update: jest.Mock; delete: jest.Mock };
};
const product = {
  id: 'p1', name: 'Tomatoes', sku: 'TOMATO', slug: 'tomatoes', description: 'Vine ripened',
  price: '19.99', costPrice: '12.00', discountPercentage: '0', categoryId: 'c1', supplierId: 's1',
  stockQty: 10, minStockLevel: 2, image: null, images: [], tags: [], attributes: {},
  archived: false, createdAt: new Date('2026-10-01T00:00:00.000Z'), updatedAt: new Date('2026-10-01T00:00:00.000Z'),
};
const request = (body: unknown) => ({
  url: 'https://freshpick.lk/api/admin/products/p1',
  json: async () => body,
  user: { userId: 'admin-1' },
}) as unknown as NextRequest;
const ctx = { params: Promise.resolve({ id: 'p1' }) };

beforeEach(() => {
  jest.clearAllMocks();
  db.product.findUnique.mockResolvedValue(product);
  db.product.update.mockImplementation(async ({ data }: { data: Record<string, unknown> }) => ({ ...product, ...data }));
  db.product.delete.mockResolvedValue(product);
});

describe('Admin product detail route', () => {
  it('returns 404 when the product does not exist', async () => {
    db.product.findUnique.mockResolvedValue(null);
    const response = await GET(request({}), ctx);
    expect(response.status).toBe(404);
    expect((await response.json()).error).toBe('Product not found');
  });

  it('rejects a negative price before loading the product', async () => {
    const response = await PUT(request({ price: -1 }), ctx);
    expect(response.status).toBe(400);
    expect(db.product.findUnique).not.toHaveBeenCalled();
  });

  it('normalizes the SKU and audits the update', async () => {
    const response = await PUT(request({ name: 'Heirloom Tomatoes', sku: ' tomato ' }), ctx);
    expect(response.status).toBe(200);
    expect(db.product.update).toHaveBeenCalledWith({
      where: { id: 'p1' },
      data: { name: 'Heirloom Tomatoes', sku: 'TOMATO' },
    });
    expect((await response.json()).product).toMatchObject({ _id: 'p1', price: 19.99, name: 'Heirloom Tomatoes' });
    expect(logAuditAction).toHaveBeenCalledWith(
      'admin-1', 'update', 'product', 'p1', expect.any(Object), expect.any(Object), expect.anything(),
    );
    expect(revalidateTag).toHaveBeenCalledWith('products', 'max');
  });

  it('deletes a product and audits the removal', async () => {
    const response = await DELETE(request({}), ctx);
    expect(response.status).toBe(200);
    expect(db.product.delete).toHaveBeenCalledWith({ where: { id: 'p1' } });
    expect(logAuditAction).toHaveBeenCalledWith(
      'admin-1', 'delete', 'product', 'p1', expect.any(Object), undefined, expect.anything(),
    );
  });
});
