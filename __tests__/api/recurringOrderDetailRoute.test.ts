import type { NextRequest } from 'next/server';
import { GET, PATCH } from '@/app/api/orders/recurring/[id]/route';
import prisma from '@/lib/prisma';

jest.mock('@/lib/auth', () => ({ requireAuth: (handler: unknown) => handler }));
jest.mock('@/lib/prisma', () => ({
  __esModule: true,
  default: {
    order: { findUnique: jest.fn(), update: jest.fn(), deleteMany: jest.fn() },
    product: { findMany: jest.fn() },
    $transaction: jest.fn(),
  },
}));
jest.mock('@/lib/services/recurringOrderService', () => ({
  hydrateRecurrence: jest.fn(() => ({ daysOfWeek: [1] })),
  RecurringOrderService: {
    calculateNextDelivery: jest.fn(() => new Date('2026-12-21T00:00:00.000Z')),
    validateRecurrencePattern: jest.fn(() => ({ valid: true, errors: [] })),
  },
}));

const db = prisma as unknown as {
  order: { findUnique: jest.Mock; update: jest.Mock; deleteMany: jest.Mock };
  product: { findMany: jest.Mock };
  $transaction: jest.Mock;
};

const order = {
  id: 'recurring-1',
  customerId: 'customer-1',
  isRecurring: true,
  scheduleStatus: 'active',
  recurrence: { daysOfWeek: [1] },
  nextDeliveryAt: new Date('2026-12-15T00:00:00.000Z'),
  subtotal: '50',
  tax: '0',
  shipping: '5',
  discount: '0',
  total: '55',
  updatedAt: new Date('2026-12-10T09:00:00.000Z'),
  items: [{
    id: 'item-1',
    productId: 'product-1',
    qty: 1,
    price: '50',
    total: '50',
    product: { id: 'product-1', name: 'Sourdough', price: '50', images: [], stockQty: 10, sku: 'BREAD-1' },
  }],
};

function request(body?: unknown) {
  return {
    url: 'https://freshpick.lk/api/orders/recurring/recurring-1',
    user: { userId: 'customer-1', role: 'customer', mongoId: 'customer-1' },
    headers: new Headers(),
    json: async () => body,
  } as unknown as NextRequest;
}

const context = { params: Promise.resolve({ id: 'recurring-1' }) };

beforeEach(() => {
  jest.clearAllMocks();
});

describe('GET /api/orders/recurring/[id]', () => {
  it('returns not found for an unknown recurring order', async () => {
    db.order.findUnique.mockResolvedValue(null);

    const response = await GET(request(), context);

    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ error: 'Recurring order not found' });
  });

  it('rejects an order that is not a recurring schedule', async () => {
    db.order.findUnique.mockResolvedValue({ ...order, isRecurring: false });

    const response = await GET(request(), context);

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: 'Order is not a recurring order' });
  });

  it('returns the recurring schedule to its owner', async () => {
    db.order.findUnique.mockResolvedValue(order);

    const response = await GET(request(), context);
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toMatchObject({
      success: true,
      data: {
        _id: 'recurring-1',
        isRecurring: true,
        subtotal: 50,
        total: 55,
        items: [{ price: 50, productId: { _id: 'product-1', name: 'Sourdough' } }],
      },
    });
  });
});

describe('PATCH /api/orders/recurring/[id]', () => {
  it('pauses the schedule without touching its delivery dates', async () => {
    db.order.findUnique.mockResolvedValue(order);
    db.order.update.mockResolvedValue({ ...order, scheduleStatus: 'paused' });

    const response = await PATCH(request({ action: 'pause' }), context);
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toMatchObject({
      success: true,
      data: { _id: 'recurring-1', scheduleStatus: 'paused' },
      message: 'Recurring order paused successfully',
    });
    expect(db.order.update).toHaveBeenCalledWith({
      where: { id: 'recurring-1' },
      data: { scheduleStatus: 'paused' },
      include: expect.anything(),
    });
  });
});
