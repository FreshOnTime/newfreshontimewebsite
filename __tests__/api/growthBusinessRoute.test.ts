import type { NextRequest } from 'next/server';
import { GET, POST } from '@/app/api/growth/business/route';
import prisma from '@/lib/prisma';
import { validateOrigin, checkRateLimit } from '@/lib/middleware/adminAuth';
import { approvedGrowthSupplier } from '@/lib/growthAccess';

jest.mock('@/lib/prisma', () => ({
  __esModule: true,
  default: {
    discoveryEvent: { groupBy: jest.fn() },
    businessFollow: { count: jest.fn() },
    savedDiscovery: { count: jest.fn() },
    foodRequest: { findMany: jest.fn(), count: jest.fn() },
    makerItem: { findMany: jest.fn() },
    growthPlan: { findUnique: jest.fn() },
    businessRequestLead: { upsert: jest.fn() },
    wholesaleListing: { count: jest.fn(), upsert: jest.fn() },
    $transaction: jest.fn(),
  },
}));
jest.mock('@/lib/auth', () => ({ requireAuth: (handler: unknown) => handler }));
jest.mock('@/lib/middleware/adminAuth', () => ({ validateOrigin: jest.fn(), checkRateLimit: jest.fn() }));
jest.mock('@/lib/growthAccess', () => ({
  approvedGrowthSupplier: jest.fn(),
  growthReply: (body: unknown, status = 200) => Response.json(body, { status }),
}));

const db = prisma as unknown as {
  discoveryEvent: { groupBy: jest.Mock };
  businessFollow: { count: jest.Mock };
  savedDiscovery: { count: jest.Mock };
  foodRequest: { findMany: jest.Mock; count: jest.Mock };
  makerItem: { findMany: jest.Mock };
  growthPlan: { findUnique: jest.Mock };
  wholesaleListing: { count: jest.Mock; upsert: jest.Mock };
  $transaction: jest.Mock;
};

const supplier = { id: 'supplier-1', name: 'Colombo Bakery', makerHandle: 'colombo-bakery' };
const version = new Date('2026-12-01T10:00:00.000Z');

function request(body?: unknown) {
  return {
    user: { userId: 'supplier-user', role: 'supplier' },
    url: 'https://freshpick.lk/api/growth/business',
    headers: new Headers(),
    json: async () => body,
  } as unknown as NextRequest;
}

beforeEach(() => {
  jest.clearAllMocks();
  (validateOrigin as jest.Mock).mockReturnValue(true);
  (checkRateLimit as jest.Mock).mockReturnValue(true);
  (approvedGrowthSupplier as jest.Mock).mockResolvedValue(supplier);
});

describe('GET /api/growth/business', () => {
  it('refuses businesses that are not approved growth suppliers', async () => {
    (approvedGrowthSupplier as jest.Mock).mockResolvedValue(null);

    const response = await GET(request());

    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: 'Approved business access required.' });
    expect(db.discoveryEvent.groupBy).not.toHaveBeenCalled();
  });

  it('returns the last 30 days of metrics, pipeline counts, and top items', async () => {
    db.discoveryEvent.groupBy.mockImplementation(async (args) => {
      if (args.by.includes('itemId')) return [{ itemId: 'item-1', _count: { _all: 9 } }];
      if (args.where.createdAt?.lt) return [{ kind: 'profile_view', _count: { _all: 4 } }];
      return [
        { kind: 'profile_view', _count: { _all: 12 } },
        { kind: 'contact_click', _count: { _all: 3 } },
      ];
    });
    db.businessFollow.count.mockResolvedValue(8);
    db.savedDiscovery.count.mockResolvedValue(3);
    db.foodRequest.findMany.mockResolvedValue([{ id: 'request-1', title: 'Weekly bread' }]);
    db.makerItem.findMany.mockImplementation(async (args) => (
      args.where.id
        ? [{ id: 'item-1', name: 'Mango Chutney' }]
        : [{ id: 'item-1', name: 'Mango Chutney', wholesale: null }]
    ));
    db.growthPlan.findUnique.mockResolvedValue({
      tier: 'growth',
      expiresAt: new Date('2027-01-01T00:00:00.000Z'),
    });
    db.foodRequest.count.mockImplementation(async (args) => {
      const status = args.where.status;
      if (!status) return 5;
      if (status === 'open') return 2;
      if (status === 'quoted') return 1;
      if (status === 'selected') return 1;
      return 1;
    });

    const response = await GET(request());
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toMatchObject({
      accountId: 'supplier-user',
      supplier: { id: 'supplier-1', name: 'Colombo Bakery' },
      metrics: { profileViews: 12, itemViews: 0, contactClicks: 3, followers: 8, saves: 3 },
      pipeline: { total: 5, awaitingQuote: 2, activeQuotes: 1, selected: 1, expired: 1 },
      tier: 'growth',
      tradeLimit: 20,
      intelligence: {
        topItems: [{ name: 'Mango Chutney', views: 9 }],
        previousProfileViews: 4,
        previousContactClicks: 0,
      },
    });
    expect(body.requests).toHaveLength(1);
  });
});

describe('POST /api/growth/business', () => {
  it('rejects incomplete lead changes before touching supplier data', async () => {
    const response = await POST(request({ action: 'lead', accountId: 'supplier-user' }));

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: 'Check required fields.' });
    expect(approvedGrowthSupplier).not.toHaveBeenCalled();
  });

  it('updates a business lead only after claiming the reviewed request version', async () => {
    const tx = {
      foodRequest: { findFirst: jest.fn().mockResolvedValue({ updatedAt: version, businessLead: null }) },
      businessRequestLead: { upsert: jest.fn().mockResolvedValue({}) },
    };
    db.$transaction.mockImplementation(async (callback: (client: typeof tx) => unknown) => callback(tx));

    const response = await POST(request({
      action: 'lead',
      accountId: 'supplier-user',
      requestId: 'request-1',
      version: version.toISOString(),
      stage: 'contacted',
      notes: 'Call back after lunch',
      followUpAt: null,
    }));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true });
    expect(tx.foodRequest.findFirst).toHaveBeenCalledWith({
      where: { id: 'request-1', supplierId: 'supplier-1' },
      select: { updatedAt: true, businessLead: { select: { updatedAt: true } } },
    });
    expect(tx.businessRequestLead.upsert).toHaveBeenCalledWith({
      where: { requestId: 'request-1' },
      create: {
        requestId: 'request-1',
        stage: 'contacted',
        notes: 'Call back after lunch',
        followUpAt: null,
      },
      update: {
        stage: 'contacted',
        notes: 'Call back after lunch',
        followUpAt: null,
      },
    });
    expect(db.$transaction).toHaveBeenCalledWith(expect.any(Function), {
      isolationLevel: expect.anything(),
    });
  });
});
