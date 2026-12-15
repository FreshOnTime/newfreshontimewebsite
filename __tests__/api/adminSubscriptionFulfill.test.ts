import type { NextRequest } from 'next/server';
import { POST } from '@/app/api/admin/subscriptions/[id]/fulfill/route';
import { BasketFulfillmentError, SubscriptionDeliveryService } from '@/lib/services/subscriptionDeliveryService';

jest.mock('@/lib/middleware/adminAuth', () => ({ requireAdmin: (handler: unknown) => handler }));
jest.mock('@/lib/services/subscriptionDeliveryService', () => {
  class BasketFulfillmentError extends Error {
    status: number;
    constructor(message: string, status = 409) {
      super(message);
      this.status = status;
    }
  }
  return { SubscriptionDeliveryService: { createPendingDelivery: jest.fn() }, BasketFulfillmentError };
});

const service = SubscriptionDeliveryService as unknown as { createPendingDelivery: jest.Mock };
const request = { url: 'https://freshpick.lk/api/admin/subscriptions/sub-1/fulfill' } as unknown as NextRequest;
const ctx = { params: Promise.resolve({ id: 'sub-1' }) };

beforeEach(() => jest.clearAllMocks());

describe('Admin subscription fulfillment', () => {
  it('returns 409 when the basket is not due', async () => {
    service.createPendingDelivery.mockResolvedValue(null);
    const response = await POST(request, ctx);
    expect(response.status).toBe(409);
    expect((await response.json()).error).toMatch(/not due|already queued/i);
    expect(service.createPendingDelivery).toHaveBeenCalledWith('sub-1');
  });

  it('creates a pending delivery and serializes its price', async () => {
    service.createPendingDelivery.mockResolvedValue({
      id: 'd1', subscriptionId: 'sub-1', status: 'pending', price: '3000.00',
    });
    const response = await POST(request, ctx);
    expect(response.status).toBe(200);
    expect((await response.json()).delivery).toMatchObject({ id: 'd1', price: 3000, status: 'pending' });
  });

  it('passes fulfillment errors through with their status', async () => {
    service.createPendingDelivery.mockRejectedValue(new BasketFulfillmentError('Insufficient stock for Tomatoes.', 409));
    const response = await POST(request, ctx);
    expect(response.status).toBe(409);
    expect((await response.json()).error).toBe('Insufficient stock for Tomatoes.');
  });

  it('returns 500 for an unexpected fulfillment failure', async () => {
    service.createPendingDelivery.mockRejectedValue(new Error('connection reset'));
    const response = await POST(request, ctx);
    expect(response.status).toBe(500);
    expect((await response.json()).error).toBe('Unable to fulfill basket. Try again later.');
  });
});
