import type { NextRequest } from 'next/server';
import { POST } from '@/app/api/discovery/events/route';
import { validateOrigin, checkRateLimit } from '@/lib/middleware/adminAuth';
import prisma from '@/lib/prisma';

jest.mock('@/lib/middleware/adminAuth', () => ({ validateOrigin: jest.fn(), checkRateLimit: jest.fn() }));
jest.mock('@/lib/prisma', () => ({
  __esModule: true,
  default: {
    makerItem: { findFirst: jest.fn() },
    supplier: { findFirst: jest.fn() },
    discoveryEvent: { createMany: jest.fn() },
  },
}));

const db = prisma as unknown as {
  makerItem: { findFirst: jest.Mock };
  supplier: { findFirst: jest.Mock };
  discoveryEvent: { createMany: jest.Mock };
};
const session = '11111111-1111-4111-8111-111111111111';
const request = (body: unknown, ip = '203.0.113.9') => ({
  headers: new Headers({ 'x-forwarded-for': ip }),
  json: async () => body,
}) as unknown as NextRequest;
const profileView = { supplierId: 'supplier-1', kind: 'profile_view', session };

describe('POST /api/discovery/events', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (validateOrigin as jest.Mock).mockReturnValue(true);
    (checkRateLimit as jest.Mock).mockReturnValue(true);
    db.discoveryEvent.createMany.mockResolvedValue({ count: 1 });
  });

  it('rejects events from a foreign origin before parsing the body', async () => {
    (validateOrigin as jest.Mock).mockReturnValue(false);

    const response = await POST(request(profileView));

    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ ok: false });
    expect(prisma.supplier.findFirst).not.toHaveBeenCalled();
  });

  it('rejects an item view without an item id and other malformed payloads', async () => {
    const response = await POST(request({ supplierId: 'supplier-1', kind: 'item_view', session }));

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ ok: false });
    expect(prisma.supplier.findFirst).not.toHaveBeenCalled();
  });

  it('rate-limits noisy clients before touching the database', async () => {
    (checkRateLimit as jest.Mock).mockReturnValue(false);

    const response = await POST(request(profileView));

    expect(response.status).toBe(429);
    expect(await response.json()).toEqual({ ok: false });
    expect(prisma.supplier.findFirst).not.toHaveBeenCalled();
  });

  it('returns 404 for suppliers or items that are not publicly listed', async () => {
    db.supplier.findFirst.mockResolvedValue(null);

    const response = await POST(request(profileView));

    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ ok: false });
    expect(db.discoveryEvent.createMany).not.toHaveBeenCalled();
  });

  it('records a deduplicated profile view and returns 202 with a private response', async () => {
    db.supplier.findFirst.mockResolvedValue({ id: 'supplier-1' });

    const response = await POST(request(profileView));

    expect(response.status).toBe(202);
    expect(await response.json()).toEqual({ ok: true });
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(db.discoveryEvent.createMany).toHaveBeenCalledWith({
      data: [expect.objectContaining({
        id: expect.stringMatching(/^[a-f0-9]{64}$/),
        supplierId: 'supplier-1',
        kind: 'profile_view',
      })],
      skipDuplicates: true,
    });
  });

  it('validates item views against the published maker item', async () => {
    db.makerItem.findFirst.mockResolvedValue({ id: 'item-1' });

    const response = await POST(request({
      supplierId: 'supplier-1',
      itemId: 'item-1',
      kind: 'item_view',
      session,
    }));

    expect(response.status).toBe(202);
    expect(db.makerItem.findFirst).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({
        id: 'item-1',
        supplierId: 'supplier-1',
        published: true,
        moderationBlocked: false,
      }),
    }));
    expect(db.supplier.findFirst).not.toHaveBeenCalled();
  });

  it('returns 503 when the event cannot be persisted', async () => {
    db.supplier.findFirst.mockResolvedValue({ id: 'supplier-1' });
    db.discoveryEvent.createMany.mockRejectedValue(new Error('database unavailable'));

    const response = await POST(request(profileView));

    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ ok: false });
  });
});
