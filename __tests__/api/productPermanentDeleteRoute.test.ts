import type { NextRequest } from 'next/server';
import { Prisma } from '@prisma/client';
import { DELETE } from '@/app/api/products/[id]/permanent/route';
import prisma from '@/lib/prisma';

jest.mock('@prisma/client', () => {
  class PrismaClientKnownRequestError extends Error {
    code: string;

    constructor(message: string, options: { code: string }) {
      super(message);
      this.code = options.code;
    }
  }

  return { Prisma: { PrismaClientKnownRequestError } };
});
jest.mock('@/lib/middleware/auth', () => ({
  requireRoles: () => (handler: unknown) => handler,
}));
jest.mock('@/lib/prisma', () => ({
  __esModule: true,
  default: { product: { delete: jest.fn() } },
}));

const remove = (prisma as unknown as { product: { delete: jest.Mock } }).product.delete;

function request() {
  return { headers: new Headers() } as unknown as NextRequest;
}

const context = (id: string) => ({ params: Promise.resolve({ id }) });

beforeEach(() => {
  jest.clearAllMocks();
});

describe('DELETE /api/products/[id]/permanent', () => {
  it('rejects a missing product id', async () => {
    const response = await DELETE(request(), context(''));

    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ success: false, message: 'Product ID is required' });
    expect(remove).not.toHaveBeenCalled();
  });

  it('maps Prisma P2025 to a not-found response', async () => {
    const NotFoundError = Prisma.PrismaClientKnownRequestError as unknown as new (
      message: string,
      options: { code: string },
    ) => Error;
    remove.mockRejectedValue(new NotFoundError('Record to delete does not exist.', { code: 'P2025' }));

    const response = await DELETE(request(), context('product-1'));

    expect(response.status).toBe(404);
    expect(await response.json()).toMatchObject({ success: false, message: 'Product not found' });
    expect(remove).toHaveBeenCalledWith({ where: { id: 'product-1' } });
  });

  it('permanently deletes an existing product', async () => {
    remove.mockResolvedValue({ id: 'product-1' });

    const response = await DELETE(request(), context('product-1'));

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      success: true,
      message: 'Product permanently deleted successfully',
    });
    expect(remove).toHaveBeenCalledWith({ where: { id: 'product-1' } });
  });

  it('returns an internal error for unexpected database failures', async () => {
    remove.mockRejectedValue(new Error('foreign key violation'));

    const response = await DELETE(request(), context('product-1'));

    expect(response.status).toBe(500);
    expect(await response.json()).toMatchObject({
      success: false,
      message: 'Failed to permanently delete product',
    });
  });
});
