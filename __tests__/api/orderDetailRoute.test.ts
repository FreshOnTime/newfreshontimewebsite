import type { NextRequest } from 'next/server';
import { GET, PATCH } from '@/app/api/orders/[id]/route';
import prisma from '@/lib/prisma';
import { syncBasketDelivery } from '@/lib/basketOrderLifecycle';

jest.mock('@/lib/auth', () => ({ requireAuth: (handler: unknown) => handler }));
jest.mock('@/lib/prisma', () => ({
  __esModule: true,
  default: {
    order: { findUnique: jest.fn(), findUniqueOrThrow: jest.fn() },
    product: { updateMany: jest.fn() },
    $transaction: jest.fn(),
  },
}));
jest.mock('@/lib/deliveryPolicy', () => ({
  DeliveryPolicyError: class DeliveryPolicyError extends Error {
    status: number;
    constructor(message: string, status = 400) {
      super(message);
      this.status = status;
    }
  },
  assertDeliveryArea: jest.fn(),
}));
jest.mock('@/lib/basketOrderLifecycle', () => ({
  BasketLifecycleError: class BasketLifecycleError extends Error {
    status: number;
    constructor(message: string, status = 409) {
      super(message);
      this.status = status;
    }
  },
  syncBasketDelivery: jest.fn(),
  validateBasketOrderTransition: jest.fn(),
}));

const db = prisma as unknown as {
  order: { findUnique: jest.Mock; findUniqueOrThrow: jest.Mock };
  product: { updateMany: jest.Mock };
  $transaction: jest.Mock;
};

const updatedAt = new Date('2026-12-10T09:00:00.000Z');
const order = {
  id: 'order-1',
  customerId: 'customer-1',
  status: 'pending',
  subtotal: '100.50',
  tax: '0',
  shipping: '5',
  discount: '0',
  total: '105.50',
  updatedAt,
  isRecurring: false,
  subscriptionDelivery: null,
  items: [{
    id: 'item-1',
    productId: 'product-1',
    qty: 2,
    price: '50',
    total: '100',
    product: { id: 'product-1', name: 'Mango', price: '50', images: [], stockQty: 5, sku: 'MANGO-1' },
  }],
};

function request(userId = 'customer-1', body?: unknown) {
  return {
    url: 'https://freshpick.lk/api/orders/order-1',
    user: { userId, role: 'customer', mongoId: userId },
    headers: new Headers(),
    json: async () => body,
  } as unknown as NextRequest;
}

const context = { params: Promise.resolve({ id: 'order-1' }) };

beforeEach(() => {
  jest.clearAllMocks();
});

describe('GET /api/orders/[id]', () => {
  it('returns not found for an unknown order', async () => {
    db.order.findUnique.mockResolvedValue(null);

    const response = await GET(request(), context);

    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ error: 'Order not found' });
  });

  it('does not disclose another customer\'s order', async () => {
    db.order.findUnique.mockResolvedValue({ ...order, customerId: 'other-customer' });

    const response = await GET(request(), context);

    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: 'Access denied' });
  });

  it('serializes money fields and the populated product for the owner', async () => {
    db.order.findUnique.mockResolvedValue(order);

    const response = await GET(request(), context);
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toMatchObject({
      success: true,
      data: {
        _id: 'order-1',
        subtotal: 100.5,
        shipping: 5,
        total: 105.5,
        items: [{
          price: 50,
          total: 100,
          productId: {
            _id: 'product-1',
            name: 'Mango',
            price: 50,
            sku: 'MANGO-1',
          },
        }],
      },
    });
  });
});

describe('PATCH /api/orders/[id]', () => {
  it('cancels the order atomically and restores the reserved stock', async () => {
    db.order.findUnique.mockResolvedValue(order);
    const updated = { ...order, status: 'cancelled' };
    const tx = {
      order: {
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
        findUniqueOrThrow: jest.fn().mockResolvedValue(updated),
      },
      product: { updateMany: jest.fn().mockResolvedValue({ count: 1 }) },
    };
    db.$transaction.mockImplementation(async (callback: (client: typeof tx) => unknown) => callback(tx));

    const response = await PATCH(request('customer-1', { action: 'cancel' }), context);
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toMatchObject({ success: true, data: { _id: 'order-1', status: 'cancelled' } });
    expect(tx.order.updateMany).toHaveBeenCalledWith({
      where: { id: 'order-1', status: 'pending', updatedAt },
      data: { status: 'cancelled' },
    });
    expect(tx.product.updateMany).toHaveBeenCalledWith({
      where: { id: 'product-1' },
      data: { stockQty: { increment: 2 } },
    });
    expect(syncBasketDelivery).toHaveBeenCalledWith(tx, null, 'cancelled');
  });
});
