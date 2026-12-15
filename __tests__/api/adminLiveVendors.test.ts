jest.mock('next/server', () => jest.requireActual('next/server'));
import type { NextRequest } from 'next/server';
import { GET, PATCH } from '@/app/api/admin/live-vendors/route';
import prisma from '@/lib/prisma';
import { eligibleLiveSupplier } from '@/lib/liveVendorService';
import { validateOrigin } from '@/lib/middleware/adminAuth';

jest.mock('@/lib/middleware/adminAuth', () => ({
  requireAdminSimple: (handler: unknown) => handler,
  validateOrigin: jest.fn(() => true),
}));
jest.mock('@/lib/prisma', () => ({
  __esModule: true,
  default: {
    liveVendor: { findMany: jest.fn(), count: jest.fn(), updateMany: jest.fn() },
    $transaction: jest.fn(),
  },
}));

const db = prisma as unknown as {
  liveVendor: { findMany: jest.Mock; count: jest.Mock; updateMany: jest.Mock };
  $transaction: jest.Mock;
};
const mockValidateOrigin = validateOrigin as jest.Mock;
const record = {
  supplierId: 'supplier-1',
  kind: 'truck',
  approval: 'pending',
  location: '',
  area: '',
  supplier: {
    name: 'Curry Wheels',
    makerHandle: 'curry-wheels',
    status: 'active',
    applicationStatus: 'approved',
    makerPublished: true,
  },
  updatedAt: '2026-12-01T00:00:00.000Z',
};
const version = '2026-12-01T00:00:00.000Z';
const body = {
  supplierId: 'supplier-1',
  version,
  decision: 'approved',
  notes: 'Permit and serving-location consent checked.',
  confirmed: true,
};
const getRequest = (query = '') =>
  ({ url: `http://localhost/api/admin/live-vendors${query}` }) as unknown as NextRequest;
const patchRequest = (payload: unknown) =>
  ({ json: async () => payload, user: { userId: 'admin-1' } }) as unknown as NextRequest;

beforeEach(() => {
  jest.resetAllMocks();
  mockValidateOrigin.mockReturnValue(true);
  db.liveVendor.findMany.mockResolvedValue([record]);
  db.liveVendor.count.mockResolvedValue(41);
  db.liveVendor.updateMany.mockResolvedValue({ count: 1 });
  db.$transaction.mockImplementation(async (operations: Promise<unknown>[]) => Promise.all(operations));
});

describe('Admin live vendor review route', () => {
  it('pages reviewed vendors and reports the total page count', async () => {
    const response = await GET(getRequest('?page=2'));
    expect(response.status).toBe(200);
    expect(response.headers.get('Cache-Control')).toBe('private, no-store');
    expect(await response.json()).toEqual({ records: [record], total: 41, page: 2, pages: 3 });
    expect(db.liveVendor.findMany).toHaveBeenCalledWith(expect.objectContaining({ skip: 20, take: 20 }));
    expect(db.liveVendor.count).toHaveBeenCalled();
  });

  it('rejects an invalid page before querying vendors', async () => {
    expect((await GET(getRequest('?page=0'))).status).toBe(400);
    expect((await GET(getRequest('?page=abc'))).status).toBe(400);
    expect(db.liveVendor.findMany).not.toHaveBeenCalled();
  });

  it('approves a vendor only with explicit consent and clears any public stop', async () => {
    const response = await PATCH(patchRequest(body));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true });
    expect(db.liveVendor.updateMany).toHaveBeenCalledWith({
      where: { supplierId: 'supplier-1', updatedAt: new Date(version), supplier: eligibleLiveSupplier },
      data: {
        location: '',
        area: '',
        latitude: null,
        longitude: null,
        note: '',
        servingUntil: null,
        checkedInAt: null,
        approval: 'approved',
        reviewNotes: body.notes,
        reviewedBy: 'admin-1',
        reviewedAt: expect.any(Date),
      },
    });
  });

  it('refuses untrusted or unconfirmed decisions and reports stale entries', async () => {
    mockValidateOrigin.mockReturnValue(false);
    expect((await PATCH(patchRequest(body))).status).toBe(403);

    mockValidateOrigin.mockReturnValue(true);
    expect((await PATCH(patchRequest({ ...body, confirmed: false }))).status).toBe(400);
    expect(db.liveVendor.updateMany).not.toHaveBeenCalled();

    db.liveVendor.updateMany.mockResolvedValue({ count: 0 });
    expect((await PATCH(patchRequest(body))).status).toBe(409);
  });
});
