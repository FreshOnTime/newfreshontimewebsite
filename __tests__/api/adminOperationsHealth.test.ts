jest.mock('next/server', () => jest.requireActual('next/server'));
import type { NextRequest } from 'next/server';
import { GET } from '@/app/api/admin/operations/health/route';
import prisma from '@/lib/prisma';

jest.mock('@/lib/middleware/adminAuth', () => ({ requireAdminSimple: (handler: unknown) => handler }));
jest.mock('@/lib/prisma', () => ({
  __esModule: true,
  default: {
    emailOutbox: { count: jest.fn() },
    subscription: { count: jest.fn() },
    order: { count: jest.fn() },
  },
}));

const db = prisma as unknown as {
  emailOutbox: { count: jest.Mock };
  subscription: { count: jest.Mock };
  order: { count: jest.Mock };
};
const request = {} as unknown as NextRequest;

beforeEach(() => {
  jest.resetAllMocks();
  db.emailOutbox.count.mockResolvedValueOnce(4).mockResolvedValueOnce(1);
  db.subscription.count.mockResolvedValue(2);
  db.order.count.mockResolvedValue(3);
});

describe('Admin operations health route', () => {
  it('reports queue depths and configured infrastructure', async () => {
    const response = await GET(request);
    expect(response.status).toBe(200);
    expect(response.headers.get('Cache-Control')).toBe('private, no-store');
    const payload = await response.json();
    expect(payload).toMatchObject({
      configuration: { pricing: true },
      queues: { pendingEmail: 4, failedEmail: 1, overdueSubscriptions: 2, overdueOrders: 3 },
    });
    expect(typeof payload.configuration.storage).toBe('boolean');
    expect(typeof payload.configuration.email).toBe('boolean');
    expect(typeof payload.configuration.siteUrl).toBe('boolean');
  });

  it('marks pricing as unconfigured instead of failing the whole check', async () => {
    const originalFee = process.env.DELIVERY_FEE_LKR;
    delete process.env.DELIVERY_FEE_LKR;
    try {
      const response = await GET(request);
      expect(response.status).toBe(200);
      expect((await response.json()).configuration.pricing).toBe(false);
    } finally {
      if (originalFee === undefined) delete process.env.DELIVERY_FEE_LKR;
      else process.env.DELIVERY_FEE_LKR = originalFee;
    }
  });

  it('returns 503 when the database queues cannot be inspected', async () => {
    db.subscription.count.mockRejectedValue(new Error('database offline'));
    const response = await GET(request);
    expect(response.status).toBe(503);
    expect(response.headers.get('Cache-Control')).toBe('private, no-store');
    expect(await response.json()).toEqual({
      error: 'Operations checks failed. Check migrations and database access.',
    });
  });
});
