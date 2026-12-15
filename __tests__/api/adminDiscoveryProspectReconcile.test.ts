jest.mock('next/server', () => jest.requireActual('next/server'));
import type { NextRequest } from 'next/server';
import { POST } from '@/app/api/admin/discovery-prospects/reconcile/route';
import prisma from '@/lib/prisma';
import { validateOrigin, checkRateLimit } from '@/lib/middleware/adminAuth';

jest.mock('@/lib/middleware/adminAuth', () => ({
  requireAdminSimple: (handler: unknown) => handler,
  validateOrigin: jest.fn(() => true),
  checkRateLimit: jest.fn(() => true),
}));
jest.mock('@/lib/prisma', () => ({ __esModule: true, default: { $transaction: jest.fn() } }));

const db = prisma as unknown as { $transaction: jest.Mock };
const mockValidateOrigin = validateOrigin as jest.Mock;
const mockCheckRateLimit = checkRateLimit as jest.Mock;
const tx = {
  discoveryProspect: { findFirst: jest.fn(), updateMany: jest.fn() },
  businessClaim: { findFirst: jest.fn() },
  supplier: { findFirst: jest.fn() },
  auditLog: { create: jest.fn() },
};
const version = '2026-12-12T04:30:00.000Z';
const body = {
  id: 'prospect-1',
  version,
  confirmed: true,
  notes: 'Checked the business registration and owner identity.',
  unlink: false,
};
const request = (payload: unknown = body) =>
  ({ json: async () => payload, user: { userId: 'admin-1' } }) as unknown as NextRequest;

beforeEach(() => {
  jest.resetAllMocks();
  mockValidateOrigin.mockReturnValue(true);
  mockCheckRateLimit.mockReturnValue(true);
  db.$transaction.mockImplementation(async (callback: (value: typeof tx) => unknown) => callback(tx));
  tx.discoveryProspect.findFirst.mockResolvedValue({
    id: 'prospect-1',
    canonicalSupplierId: null,
    reviewStatus: 'approved',
    permissionStatus: 'cleared',
  });
  tx.businessClaim.findFirst.mockResolvedValue({ user: { supplierId: 'supplier-1' } });
  tx.supplier.findFirst.mockResolvedValue({ id: 'supplier-1' });
  tx.discoveryProspect.updateMany.mockResolvedValue({ count: 1 });
  tx.auditLog.create.mockResolvedValue({ id: 'audit-1' });
});

describe('Admin discovery prospect reconciliation', () => {
  it('rejects untrusted, rate-limited, or incomplete reconciliation requests', async () => {
    mockValidateOrigin.mockReturnValue(false);
    expect((await POST(request())).status).toBe(403);

    mockValidateOrigin.mockReturnValue(true);
    mockCheckRateLimit.mockReturnValue(false);
    expect((await POST(request())).status).toBe(429);

    mockCheckRateLimit.mockReturnValue(true);
    expect((await POST(request({ ...body, confirmed: false }))).status).toBe(400);
    expect((await POST(request({ ...body, notes: 'ok' }))).status).toBe(400);
    expect((await POST(request({ ...body, version: 'not-a-date' }))).status).toBe(400);
    expect(db.$transaction).not.toHaveBeenCalled();
  });

  it('links the verified claimant and records the reconciliation', async () => {
    const response = await POST(request());
    expect(response.status).toBe(200);
    expect(response.headers.get('Cache-Control')).toBe('private, no-store');
    expect(await response.json()).toEqual({ ok: true });
    expect(db.$transaction).toHaveBeenCalledWith(expect.any(Function), { isolationLevel: 'Serializable' });
    expect(tx.businessClaim.findFirst).toHaveBeenCalledWith({
      where: { prospectId: 'prospect-1', status: 'verified' },
      select: { user: { select: { supplierId: true } } },
    });
    expect(tx.discoveryProspect.updateMany).toHaveBeenCalledWith({
      where: { id: 'prospect-1', updatedAt: new Date(version) },
      data: { canonicalSupplierId: 'supplier-1' },
    });
    expect(tx.auditLog.create).toHaveBeenCalledWith({
      data: {
        userId: 'admin-1',
        action: 'prospect_reconcile',
        resourceType: 'discovery_prospect',
        resourceId: 'prospect-1',
        after: { supplierId: 'supplier-1', notes: body.notes },
      },
    });
  });

  it('can unlink a stale canonical business without requiring an eligible claimant', async () => {
    tx.discoveryProspect.findFirst.mockResolvedValue({
      id: 'prospect-1',
      canonicalSupplierId: 'supplier-old',
      reviewStatus: 'rejected',
      permissionStatus: 'denied',
    });

    const response = await POST(request({ ...body, unlink: true }));
    expect(response.status).toBe(200);
    expect(tx.businessClaim.findFirst).not.toHaveBeenCalled();
    expect(tx.supplier.findFirst).not.toHaveBeenCalled();
    expect(tx.discoveryProspect.updateMany).toHaveBeenCalledWith({
      where: { id: 'prospect-1', updatedAt: new Date(version) },
      data: { canonicalSupplierId: null },
    });
  });

  it('reports a conflict when the record changed or the claimant is ineligible', async () => {
    tx.discoveryProspect.updateMany.mockResolvedValue({ count: 0 });
    expect((await POST(request())).status).toBe(409);

    tx.discoveryProspect.updateMany.mockResolvedValue({ count: 1 });
    tx.discoveryProspect.findFirst.mockResolvedValue({
      id: 'prospect-1',
      canonicalSupplierId: null,
      reviewStatus: 'pending',
      permissionStatus: 'cleared',
    });
    expect((await POST(request())).status).toBe(409);
    expect(tx.auditLog.create).not.toHaveBeenCalled();
  });
});
