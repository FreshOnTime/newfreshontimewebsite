import type { NextRequest } from 'next/server';
import { GET, POST } from '@/app/api/growth/customer/route';
import prisma from '@/lib/prisma';
import { validateOrigin, checkRateLimit } from '@/lib/middleware/adminAuth';

jest.mock('@/lib/prisma', () => ({
  __esModule: true,
  default: {
    foodRequest: { findMany: jest.fn(), count: jest.fn(), create: jest.fn(), createMany: jest.fn(), updateMany: jest.fn() },
    businessClaim: { findMany: jest.fn(), findFirst: jest.fn(), findUnique: jest.fn(), create: jest.fn(), updateMany: jest.fn() },
    discoveryProspect: { findFirst: jest.fn() },
    supplier: { findFirst: jest.fn(), count: jest.fn() },
    user: { findUnique: jest.fn() },
    wholesaleListing: { findFirst: jest.fn() },
    $transaction: jest.fn(),
  },
}));
jest.mock('@/lib/auth', () => ({ requireAuth: (handler: unknown) => handler }));
jest.mock('@/lib/middleware/adminAuth', () => ({ validateOrigin: jest.fn(), checkRateLimit: jest.fn() }));
jest.mock('@/lib/growthAccess', () => ({
  growthReply: (body: unknown, status = 200) => Response.json(body, { status }),
}));

const db = prisma as unknown as {
  foodRequest: { findMany: jest.Mock; count: jest.Mock; create: jest.Mock; createMany: jest.Mock; updateMany: jest.Mock };
  businessClaim: { findMany: jest.Mock; findFirst: jest.Mock; findUnique: jest.Mock; create: jest.Mock; updateMany: jest.Mock };
  discoveryProspect: { findFirst: jest.Mock };
  supplier: { findFirst: jest.Mock; count: jest.Mock };
  user: { findUnique: jest.Mock };
  wholesaleListing: { findFirst: jest.Mock };
  $transaction: jest.Mock;
};

function request(body?: unknown) {
  return {
    user: { userId: 'customer-1', role: 'customer' },
    url: 'https://freshpick.lk/api/growth/customer',
    headers: new Headers(),
    json: async () => body,
  } as unknown as NextRequest;
}

beforeEach(() => {
  jest.clearAllMocks();
  (validateOrigin as jest.Mock).mockReturnValue(true);
  (checkRateLimit as jest.Mock).mockReturnValue(true);
  db.foodRequest.findMany.mockResolvedValue([]);
  db.businessClaim.findMany.mockResolvedValue([]);
});

describe('GET /api/growth/customer', () => {
  it('returns the customer requests and ownership claims', async () => {
    db.foodRequest.findMany.mockResolvedValue([
      { id: 'request-1', title: 'Birthday cake', supplier: { name: 'Colombo Bakery', makerHandle: 'colombo-bakery' } },
    ]);
    db.businessClaim.findMany.mockResolvedValue([
      { id: 'claim-1', status: 'pending', prospectId: 'prospect-1', prospect: { name: 'Colombo Bakery' } },
    ]);

    const response = await GET(request());
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toMatchObject({
      accountId: 'customer-1',
      requests: [{ id: 'request-1', title: 'Birthday cake' }],
      claims: [{ id: 'claim-1', status: 'pending' }],
    });
    expect(db.foodRequest.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { userId: 'customer-1' },
      take: 100,
    }));
    expect(db.businessClaim.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { userId: 'customer-1' },
      take: 100,
    }));
  });
});

describe('POST /api/growth/customer', () => {
  it('rejects an incomplete claim payload', async () => {
    const response = await POST(request({ action: 'claim', accountId: 'customer-1' }));

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: 'Check the required fields and values.' });
    expect(db.discoveryProspect.findFirst).not.toHaveBeenCalled();
  });

  it('hides prospects that are not publicly reviewed and cleared', async () => {
    db.discoveryProspect.findFirst.mockResolvedValue(null);

    const response = await POST(request({
      action: 'claim',
      accountId: 'customer-1',
      prospectId: 'prospect-1',
      evidence: 'Business registration certificate',
    }));

    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ error: 'Listing unavailable.' });
    expect(db.$transaction).not.toHaveBeenCalled();
  });

  it('creates a pending ownership claim inside a serializable transaction', async () => {
    db.discoveryProspect.findFirst.mockResolvedValue({ id: 'prospect-1' });
    const tx = {
      businessClaim: {
        findFirst: jest.fn().mockResolvedValue(null),
        findUnique: jest.fn().mockResolvedValue(null),
        create: jest.fn().mockResolvedValue({}),
        updateMany: jest.fn(),
      },
    };
    db.$transaction.mockImplementation(async (callback: (client: typeof tx) => unknown) => callback(tx));

    const response = await POST(request({
      action: 'claim',
      accountId: 'customer-1',
      prospectId: 'prospect-1',
      evidence: 'Business registration certificate',
    }));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true, status: 'pending' });
    expect(tx.businessClaim.findFirst).toHaveBeenCalledWith({
      where: { prospectId: 'prospect-1', status: 'verified' },
      select: { id: true },
    });
    expect(tx.businessClaim.create).toHaveBeenCalledWith({
      data: {
        userId: 'customer-1',
        prospectId: 'prospect-1',
        evidence: 'Business registration certificate',
      },
    });
    expect(db.$transaction).toHaveBeenCalledWith(expect.any(Function), {
      isolationLevel: expect.anything(),
    });
  });
});
