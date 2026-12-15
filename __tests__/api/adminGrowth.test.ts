jest.mock('next/server', () => jest.requireActual('next/server'));
import type { NextRequest } from 'next/server';
import { GET, POST } from '@/app/api/admin/growth/route';
import prisma from '@/lib/prisma';
import { validateOrigin } from '@/lib/middleware/adminAuth';

jest.mock('@/lib/middleware/adminAuth', () => ({
  requireAdminSimple: (handler: unknown) => handler,
  validateOrigin: jest.fn(() => true),
}));
jest.mock('@/lib/prisma', () => ({
  __esModule: true,
  default: {
    businessClaim: { findMany: jest.fn(), updateMany: jest.fn() },
    supplier: { findMany: jest.fn(), count: jest.fn(), findFirst: jest.fn() },
    wholesaleListing: { findMany: jest.fn(), updateMany: jest.fn() },
    foodRequest: { groupBy: jest.fn() },
    discoveryEvent: { groupBy: jest.fn() },
    makerItem: { count: jest.fn() },
    growthPlan: { upsert: jest.fn() },
    auditLog: { create: jest.fn() },
    $transaction: jest.fn(),
  },
}));

const db = prisma as unknown as {
  businessClaim: { findMany: jest.Mock; updateMany: jest.Mock };
  supplier: { findMany: jest.Mock; count: jest.Mock; findFirst: jest.Mock };
  wholesaleListing: { findMany: jest.Mock; updateMany: jest.Mock };
  foodRequest: { groupBy: jest.Mock };
  discoveryEvent: { groupBy: jest.Mock };
  makerItem: { count: jest.Mock };
  growthPlan: { upsert: jest.Mock };
  auditLog: { create: jest.Mock };
  $transaction: jest.Mock;
};
const mockValidateOrigin = validateOrigin as jest.Mock;
const tx = {
  businessClaim: { findFirst: jest.fn(), updateMany: jest.fn() },
  supplier: { findFirst: jest.fn() },
  growthPlan: { upsert: jest.fn() },
  wholesaleListing: { updateMany: jest.fn() },
  auditLog: { create: jest.fn() },
};
const pageRequest = (query = '') =>
  ({ nextUrl: { searchParams: new URLSearchParams(query) } }) as unknown as NextRequest;
const writeRequest = (body: unknown) =>
  ({ json: async () => body, user: { userId: 'admin-1' } }) as unknown as NextRequest;
const claim = {
  action: 'claim',
  id: 'claim-1',
  version: '2026-12-01T00:00:00.000Z',
  decision: 'verified',
  notes: 'Verified registration documents.',
  confirmed: true,
};
const plan = {
  action: 'plan',
  supplierId: 'supplier-1',
  tier: 'growth',
  expiresAt: '2099-01-01T00:00:00.000Z',
  notes: 'Approved growth trial.',
};

beforeEach(() => {
  jest.resetAllMocks();
  mockValidateOrigin.mockReturnValue(true);
  db.businessClaim.findMany.mockResolvedValue([{ id: 'claim-1', status: 'pending' }]);
  db.supplier.findMany.mockResolvedValue([{ id: 'supplier-1', name: 'Harbour Greens', growthPlan: null }]);
  db.wholesaleListing.findMany.mockResolvedValue([{ itemId: 'item-1' }]);
  db.foodRequest.groupBy
    .mockResolvedValueOnce([{ status: 'open', _count: { _all: 4 } }])
    .mockResolvedValueOnce([{ kind: 'custom', _count: { _all: 2 } }]);
  db.discoveryEvent.groupBy.mockResolvedValue([{ kind: 'profile_view', _count: { _all: 9 } }]);
  db.supplier.count.mockResolvedValue(12);
  db.makerItem.count.mockResolvedValue(48);
  db.$transaction.mockImplementation(async (callback: (value: typeof tx) => unknown) => callback(tx));
  tx.businessClaim.findFirst.mockImplementation(async (query: { where?: { status?: string } }) => (
    query.where?.status === 'pending' ? { prospectId: 'prospect-1' } : null
  ));
  tx.businessClaim.updateMany.mockResolvedValue({ count: 1 });
  tx.supplier.findFirst.mockResolvedValue({ id: 'supplier-1' });
  tx.growthPlan.upsert.mockResolvedValue({ supplierId: 'supplier-1' });
  tx.auditLog.create.mockResolvedValue({ id: 'audit-1' });
});

describe('Admin growth operations', () => {
  it('returns the review queues and mapped intelligence counts', async () => {
    const response = await GET(pageRequest());
    expect(response.status).toBe(200);
    expect(response.headers.get('Cache-Control')).toBe('private, no-store');
    const payload = await response.json();
    expect(payload).toMatchObject({
      claims: [{ id: 'claim-1' }],
      plans: [{ id: 'supplier-1' }],
      trade: [{ itemId: 'item-1' }],
      requests: [{ status: 'open', _count: { _all: 4 } }],
      intelligence: {
        periodDays: 30,
        publicBusinesses: 12,
        publicItems: 48,
        activity: [{ kind: 'profile_view', count: 9 }],
        requestKinds: [{ kind: 'custom', count: 2 }],
      },
    });
    expect(payload.pagination).toBeUndefined();
    expect(db.businessClaim.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { status: 'pending' }, take: 100, orderBy: [{ createdAt: 'asc' }, { id: 'asc' }] })
    );
  });

  it('paginates each growth queue independently while keeping the first page bounded', async () => {
    db.businessClaim.findMany.mockResolvedValue(
      Array.from({ length: 26 }, (_, index) => ({ id: `claim-${index}` }))
    );

    const response = await GET(pageRequest('?claimsPage=2'));
    const payload = await response.json();
    expect(response.status).toBe(200);
    expect(db.businessClaim.findMany).toHaveBeenCalledWith(expect.objectContaining({ skip: 25, take: 26 }));
    expect(db.supplier.findMany).toHaveBeenCalledWith(expect.objectContaining({ skip: 0, take: 26 }));
    expect(payload.claims).toHaveLength(25);
    expect(payload.pagination).toEqual({
      claims: { page: 2, more: true },
      plans: { page: 1, more: false },
      trade: { page: 1, more: false },
    });
  });

  it('verifies a pending claim and records the reviewer', async () => {
    const response = await POST(writeRequest(claim));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true });
    expect(tx.businessClaim.updateMany).toHaveBeenCalledWith({
      where: { id: 'claim-1', status: 'pending', updatedAt: new Date(claim.version) },
      data: { status: 'verified', reviewNotes: claim.notes },
    });
    expect(tx.auditLog.create).toHaveBeenCalledWith({
      data: {
        userId: 'admin-1',
        action: 'growth_claim',
        resourceType: 'growth_platform',
        resourceId: 'claim-1',
        after: claim,
      },
    });
  });

  it('only writes valid, confirmed reviews and eligible plans', async () => {
    mockValidateOrigin.mockReturnValue(false);
    expect((await POST(writeRequest(claim))).status).toBe(403);
    mockValidateOrigin.mockReturnValue(true);

    expect((await POST(writeRequest({ action: 'claim' }))).status).toBe(400);
    expect((await POST(writeRequest({ ...claim, confirmed: false }))).status).toBe(409);
    expect(tx.auditLog.create).not.toHaveBeenCalled();

    tx.businessClaim.updateMany.mockResolvedValue({ count: 0 });
    expect((await POST(writeRequest(claim))).status).toBe(409);
    expect(tx.auditLog.create).not.toHaveBeenCalled();

    const response = await POST(writeRequest(plan));
    expect(response.status).toBe(200);
    expect(tx.growthPlan.upsert).toHaveBeenCalledWith({
      where: { supplierId: 'supplier-1' },
      create: { supplierId: 'supplier-1', tier: 'growth', expiresAt: new Date(plan.expiresAt) },
      update: { tier: 'growth', expiresAt: new Date(plan.expiresAt) },
    });
    expect(tx.auditLog.create).toHaveBeenCalledWith({
      data: {
        userId: 'admin-1',
        action: 'growth_plan',
        resourceType: 'growth_platform',
        resourceId: 'supplier-1',
        after: plan,
      },
    });
  });
});
