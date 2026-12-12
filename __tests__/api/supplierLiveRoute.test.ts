import type { NextRequest } from 'next/server';
import { GET, POST } from '@/app/api/suppliers/live/route';
import prisma from '@/lib/prisma';
import { validateOrigin } from '@/lib/middleware/adminAuth';

jest.mock('@/lib/auth', () => ({ requireAuth: (handler: unknown) => handler }));
jest.mock('@/lib/middleware/adminAuth', () => ({ validateOrigin: jest.fn() }));
jest.mock('@/lib/prisma', () => ({
  __esModule: true,
  default: {
    user: { findUnique: jest.fn() },
    liveVendor: { findUnique: jest.fn(), create: jest.fn(), updateMany: jest.fn() },
  },
}));

const db = prisma as unknown as {
  user: { findUnique: jest.Mock };
  liveVendor: { findUnique: jest.Mock; create: jest.Mock; updateMany: jest.Mock };
};
const originAllowed = validateOrigin as jest.Mock;

const supplier = {
  id: 'sup-1',
  status: 'active',
  applicationStatus: 'approved',
  makerPublished: true,
  makerHandle: 'maker-kitchen',
  makerWhatsApp: '+94771234567',
  businessPublicEmail: null,
  businessPublicPhone: null,
  businessWebsite: null,
  businessInstagram: null,
  businessFacebook: null,
  businessTikTok: null,
};

const request = (role = 'supplier') => ({
  user: { userId: 'user-1', role },
  headers: new Headers(),
}) as unknown as NextRequest;
const jsonRequest = (body: unknown) => ({
  user: { userId: 'user-1', role: 'supplier' },
  headers: new Headers(),
  json: async () => body,
}) as unknown as NextRequest;
const startBody = {
  action: 'start',
  location: 'Colombo Fort',
  area: 'Colombo',
  note: 'Hot food',
  latitude: 6.9344,
  longitude: 79.8428,
  hours: 2,
  consent: true,
};

beforeEach(() => {
  jest.clearAllMocks();
  originAllowed.mockReturnValue(true);
  db.user.findUnique.mockResolvedValue({ supplier });
  db.liveVendor.findUnique.mockResolvedValue(null);
  db.liveVendor.create.mockResolvedValue({ id: 'live-1' });
  db.liveVendor.updateMany.mockResolvedValue({ count: 1 });
});

describe('/api/suppliers/live', () => {
  it('denies non-suppliers and reports eligibility only for publishable profiles', async () => {
    const denied = await GET(request('customer'));
    expect(denied.status).toBe(403);
    expect(db.user.findUnique).not.toHaveBeenCalled();

    const record = { id: 'live-1', approval: 'approved', servingUntil: null };
    db.liveVendor.findUnique.mockResolvedValue(record);
    const response = await GET(request());
    expect(response.status).toBe(200);
    expect(response.headers.get('Cache-Control')).toBe('private, no-store');
    expect(await response.json()).toEqual({ record, eligible: true });
    expect(db.user.findUnique).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 'user-1' } }),
    );
  });

  it('rejects foreign origins and malformed start actions without writing', async () => {
    originAllowed.mockReturnValueOnce(false);
    const foreign = await POST(jsonRequest({ action: 'apply', kind: 'truck' }));
    expect(foreign.status).toBe(403);
    expect(db.user.findUnique).not.toHaveBeenCalled();
    expect(db.liveVendor.create).not.toHaveBeenCalled();

    const invalid = await POST(jsonRequest({ action: 'apply' }));
    expect(invalid.status).toBe(400);
    expect(db.liveVendor.create).not.toHaveBeenCalled();

    const unpaired = await POST(jsonRequest({ ...startBody, longitude: null }));
    expect(unpaired.status).toBe(400);
    expect(await unpaired.json()).toEqual({ error: 'Provide both coordinates or neither.' });
    expect(db.liveVendor.updateMany).not.toHaveBeenCalled();
  });

  it('does not replace an existing live application and creates a new one once', async () => {
    db.liveVendor.findUnique.mockResolvedValueOnce({ id: 'live-1' });
    const existing = await POST(jsonRequest({ action: 'apply', kind: 'truck' }));
    expect(existing.status).toBe(409);
    expect(db.liveVendor.create).not.toHaveBeenCalled();

    db.liveVendor.findUnique.mockResolvedValueOnce(null);
    const created = await POST(jsonRequest({ action: 'apply', kind: 'truck' }));
    expect(created.status).toBe(201);
    expect(await created.json()).toEqual({ ok: true });
    expect(db.liveVendor.create).toHaveBeenCalledWith({
      data: { supplierId: 'sup-1', kind: 'truck' },
    });
  });

  it('scopes start and stop writes to the supplier owner and rejects stale starts', async () => {
    const started = await POST(jsonRequest(startBody));
    expect(started.status).toBe(200);
    const startCall = db.liveVendor.updateMany.mock.calls[0][0];
    expect(startCall.where).toMatchObject({
      supplierId: 'sup-1',
      approval: 'approved',
      supplier: { products: { some: { id: 'user-1', role: 'supplier', isBanned: false } } },
    });
    expect(startCall.data).toMatchObject({
      location: 'Colombo Fort',
      area: 'Colombo',
      latitude: 6.9344,
      longitude: 79.8428,
      checkedInAt: expect.any(Date),
      servingUntil: expect.any(Date),
    });

    db.liveVendor.updateMany.mockResolvedValueOnce({ count: 0 });
    const stale = await POST(jsonRequest(startBody));
    expect(stale.status).toBe(409);

    const stopped = await POST(jsonRequest({ action: 'stop' }));
    expect(stopped.status).toBe(200);
    expect(db.liveVendor.updateMany).toHaveBeenLastCalledWith({
      where: {
        supplierId: 'sup-1',
        supplier: { products: { some: { id: 'user-1', role: 'supplier', isBanned: false } } },
      },
      data: {
        location: '',
        area: '',
        latitude: null,
        longitude: null,
        note: '',
        servingUntil: null,
        checkedInAt: null,
      },
    });
  });
});
