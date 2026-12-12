jest.mock('next/server', () => jest.requireActual('next/server'));
import type { NextRequest } from 'next/server';
import { GET, POST, PATCH } from '@/app/api/admin/supply/route';
import prisma from '@/lib/prisma';

jest.mock('@/lib/middleware/adminAuth', () => ({ requireAdminSimple: (handler: unknown) => handler }));
jest.mock('@/lib/prisma', () => ({
  __esModule: true,
  default: {
    supplyOffer: { findMany: jest.fn(), findUnique: jest.fn(), updateMany: jest.fn() },
    supplyRequest: { findMany: jest.fn(), upsert: jest.fn(), updateMany: jest.fn() },
    $queryRaw: jest.fn(),
    $transaction: jest.fn(),
  },
}));

const db = prisma as unknown as {
  supplyOffer: { findMany: jest.Mock; findUnique: jest.Mock; updateMany: jest.Mock };
  supplyRequest: { findMany: jest.Mock; upsert: jest.Mock; updateMany: jest.Mock };
  $queryRaw: jest.Mock;
  $transaction: jest.Mock;
};
const tx = {
  supplyOffer: { findUnique: jest.fn(), updateMany: jest.fn() },
  supplyRequest: { updateMany: jest.fn() },
};
const buying = {
  id: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
  product: 'Tomatoes',
  unit: 'kg',
  quantity: 25,
  grade: 'A',
  area: 'Nuwara Eliya',
  deadline: '2099-01-01',
  pickup: '2099-01-02',
};
const getRequest = (query = '') =>
  ({ url: `http://localhost/api/admin/supply${query}` }) as unknown as NextRequest;
const writeRequest = (payload: unknown) =>
  ({ json: async () => payload, user: { userId: 'admin-1' } }) as unknown as NextRequest;

beforeEach(() => {
  jest.resetAllMocks();
  db.supplyOffer.findMany.mockResolvedValue(Array.from({ length: 26 }, (_, index) => ({ id: `offer-${index}` })));
  db.supplyRequest.findMany.mockResolvedValue([{ id: 'request-1', pickup: '2026-12-20', remaining: 20 }]);
  db.$queryRaw.mockResolvedValue([{ growers: 6, repeated: 2, hours: 4.5 }]);
  db.supplyRequest.upsert.mockResolvedValue({ id: buying.id });
  db.$transaction.mockImplementation(async (callback: (value: typeof tx) => unknown) => callback(tx));
  tx.supplyOffer.findUnique.mockResolvedValue({
    id: 'offer-1',
    status: 'proposed',
    requestId: 'request-1',
    agreedQty: 10,
    quantity: { lt: jest.fn(() => false) },
  });
  tx.supplyOffer.updateMany.mockResolvedValue({ count: 1 });
  tx.supplyRequest.updateMany.mockResolvedValue({ count: 1 });
});

describe('Admin supply pilot route', () => {
  it('validates the offset and returns a bounded offer queue with live metrics', async () => {
    expect((await GET(getRequest('?offset=-1'))).status).toBe(400);
    expect((await GET(getRequest('?offset=abc'))).status).toBe(400);
    expect(db.supplyOffer.findMany).not.toHaveBeenCalled();

    const response = await GET(getRequest());
    expect(response.status).toBe(200);
    expect(response.headers.get('Cache-Control')).toBe('private, no-store');
    const payload = await response.json();
    expect(payload.offers).toHaveLength(25);
    expect(payload.more).toBe(true);
    expect(payload.requests).toEqual([{ id: 'request-1', pickup: '2026-12-20', remaining: 20 }]);
    expect(payload.metrics).toEqual({ growers: 6, repeated: 2, hours: 4.5 });
    expect(db.supplyOffer.findMany).toHaveBeenCalledWith({
      skip: 0,
      take: 26,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      include: { request: true },
    });
    expect(db.supplyRequest.findMany).toHaveBeenCalledWith({
      where: { pickup: { gte: expect.any(String) } },
      orderBy: { pickup: 'asc' },
    });
  });

  it('saves an idempotent buying request with its full remaining quantity', async () => {
    const response = await POST(writeRequest(buying));
    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({ saved: true });
    expect(db.supplyRequest.upsert).toHaveBeenCalledWith({
      where: { id: buying.id },
      create: { ...buying, remaining: buying.quantity },
      update: {},
    });
  });

  it('rejects stale deadlines and invalid quantities without saving', async () => {
    expect((await POST(writeRequest({ ...buying, deadline: '2000-01-01', pickup: '2000-01-02' }))).status).toBe(400);
    expect((await POST(writeRequest({ ...buying, quantity: 0 }))).status).toBe(400);
    expect(db.supplyRequest.upsert).not.toHaveBeenCalled();
  });

  it('reserves request quantity on confirmation and reports settled or missing offers', async () => {
    const response = await PATCH(writeRequest({ id: 'offer-1', action: 'confirm' }));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ saved: true });
    expect(tx.supplyRequest.updateMany).toHaveBeenCalledWith({
      where: { id: 'request-1', remaining: { gte: 10 }, pickup: { gte: expect.any(String) } },
      data: { remaining: { decrement: 10 } },
    });
    expect(tx.supplyOffer.updateMany).toHaveBeenCalledWith({
      where: { id: 'offer-1', status: 'proposed' },
      data: { status: 'confirmed' },
    });

    tx.supplyOffer.findUnique.mockResolvedValue(null);
    const conflict = await PATCH(writeRequest({ id: 'missing', action: 'handover' }));
    expect(conflict.status).toBe(409);
    expect(await conflict.json()).toEqual({ error: 'Offer no longer available.' });
  });
});
