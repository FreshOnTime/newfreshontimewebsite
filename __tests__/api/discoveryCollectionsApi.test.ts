import type { NextRequest } from 'next/server';
import { GET, POST } from '@/app/api/discovery/collections/route';
import { validateOrigin, checkRateLimit } from '@/lib/middleware/adminAuth';
import prisma from '@/lib/prisma';

jest.mock('@/lib/auth', () => ({ requireAuth: (handler: unknown) => handler }));
jest.mock('@/lib/middleware/adminAuth', () => ({ validateOrigin: jest.fn(), checkRateLimit: jest.fn() }));
jest.mock('@/lib/prisma', () => ({
  __esModule: true,
  default: {
    discoveryCollection: {
      findMany: jest.fn(),
      count: jest.fn(),
      create: jest.fn(),
      updateMany: jest.fn(),
      deleteMany: jest.fn(),
    },
    savedDiscovery: { count: jest.fn() },
    $transaction: jest.fn(),
  },
}));

const db = prisma as unknown as {
  discoveryCollection: {
    findMany: jest.Mock;
    count: jest.Mock;
    create: jest.Mock;
    updateMany: jest.Mock;
    deleteMany: jest.Mock;
  };
  savedDiscovery: { count: jest.Mock };
  $transaction: jest.Mock;
};
const request = (body?: unknown) => ({
  headers: new Headers(),
  user: { userId: 'owner', role: 'customer' },
  json: async () => body,
}) as unknown as NextRequest;
const href = '/makers/cake';
const createBody = { action: 'create', accountId: 'owner', title: 'Weekend list', hrefs: [href] };
const tx = (savedCount = 1, collectionCount = 0) => ({
  savedDiscovery: { count: jest.fn().mockResolvedValue(savedCount) },
  discoveryCollection: {
    count: jest.fn().mockResolvedValue(collectionCount),
    create: jest.fn().mockResolvedValue({ id: 'collection-1' }),
    updateMany: jest.fn(),
    deleteMany: jest.fn(),
  },
});

describe('/api/discovery/collections', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (validateOrigin as jest.Mock).mockReturnValue(true);
    (checkRateLimit as jest.Mock).mockReturnValue(true);
  });

  it('lists only the authenticated account’s collections, bounded by the collection cap', async () => {
    const updatedAt = new Date('2026-12-01T00:00:00.000Z');
    const rows = [{ id: 'collection-1', title: 'Weekend list', hrefs: [href], shareToken: null, updatedAt }];
    db.discoveryCollection.findMany.mockResolvedValue(rows);

    const response = await GET(request());

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      accountId: 'owner',
      collections: [{ ...rows[0], updatedAt: updatedAt.toISOString() }],
    });
    expect(db.discoveryCollection.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { userId: 'owner' },
      take: 30,
    }));
  });

  it('returns 503 when the collection list cannot be read', async () => {
    db.discoveryCollection.findMany.mockRejectedValue(new Error('database unavailable'));

    const response = await GET(request());

    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ error: 'Collections unavailable.' });
  });

  it('rejects an invalid collection payload', async () => {
    const response = await POST(request({ action: 'create', accountId: 'owner', title: '', hrefs: [] }));

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: 'Invalid collection.' });
    expect(db.$transaction).not.toHaveBeenCalled();
  });

  it('rejects writes triggered from a foreign origin', async () => {
    (validateOrigin as jest.Mock).mockReturnValue(false);

    const response = await POST(request(createBody));

    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: 'Invalid origin' });
    expect(db.$transaction).not.toHaveBeenCalled();
  });

  it('refuses to write a collection owned by another account', async () => {
    const response = await POST(request({ ...createBody, accountId: 'someone-else' }));

    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({ error: 'Account changed.' });
    expect(db.$transaction).not.toHaveBeenCalled();
  });

  it('rejects creation when a saved item is missing or the cap is reached', async () => {
    db.$transaction.mockImplementation(async (fn: (store: unknown) => Promise<unknown>) => fn(tx(0)));
    const missing = await POST(request(createBody));
    expect(missing.status).toBe(409);
    expect(await missing.json()).toEqual({
      error: 'Collection changed, limit reached, or a saved item is missing. Refresh.',
    });

    db.$transaction.mockImplementation(async (fn: (store: unknown) => Promise<unknown>) => fn(tx(1, 30)));
    expect((await POST(request(createBody))).status).toBe(409);
  });

  it('creates a collection from saved items under the verified owner', async () => {
    const store = tx();
    db.$transaction.mockImplementation(async (fn: (store: unknown) => Promise<unknown>) => fn(store));

    const response = await POST(request(createBody));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true });
    expect(store.savedDiscovery.count).toHaveBeenCalledWith({ where: { userId: 'owner', href: { in: [href] } } });
    expect(store.discoveryCollection.create).toHaveBeenCalledWith({
      data: { userId: 'owner', title: 'Weekend list', hrefs: [href] },
    });
  });
});
