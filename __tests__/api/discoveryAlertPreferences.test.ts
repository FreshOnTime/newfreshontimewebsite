import type { NextRequest } from 'next/server';
import { GET, PUT } from '@/app/api/discovery/alerts/preferences/route';
import { validateOrigin, checkRateLimit } from '@/lib/middleware/adminAuth';
import prisma from '@/lib/prisma';

jest.mock('@/lib/auth', () => ({ requireAuth: (handler: unknown) => handler }));
jest.mock('@/lib/middleware/adminAuth', () => ({ validateOrigin: jest.fn(), checkRateLimit: jest.fn() }));
jest.mock('@/lib/prisma', () => ({
  __esModule: true,
  default: {
    discoveryNotificationPreference: { findUnique: jest.fn(), upsert: jest.fn() },
    $transaction: jest.fn(),
  },
}));

const db = prisma as unknown as {
  discoveryNotificationPreference: { findUnique: jest.Mock; upsert: jest.Mock };
  $transaction: jest.Mock;
};
const request = (body?: unknown) => ({
  headers: new Headers(),
  user: { userId: 'owner', role: 'customer' },
  json: async () => body,
}) as unknown as NextRequest;
const validBody = {
  accountId: 'owner',
  preferences: { products: true, articles: false, batches: false, digest: false },
};

describe('/api/discovery/alerts/preferences', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (validateOrigin as jest.Mock).mockReturnValue(true);
    (checkRateLimit as jest.Mock).mockReturnValue(true);
  });

  it('reads only the authenticated account’s alert flags', async () => {
    db.discoveryNotificationPreference.findUnique.mockResolvedValue({
      userId: 'owner',
      productsSince: new Date('2026-12-01T00:00:00.000Z'),
      articlesSince: null,
      batchesSince: new Date('2026-12-05T00:00:00.000Z'),
      digestSince: null,
    });

    const response = await GET(request());

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      accountId: 'owner',
      preferences: { products: true, articles: false, batches: true, digest: false },
    });
    expect(db.discoveryNotificationPreference.findUnique).toHaveBeenCalledWith({ where: { userId: 'owner' } });
  });

  it('returns 503 instead of empty preferences when the read fails', async () => {
    db.discoveryNotificationPreference.findUnique.mockRejectedValue(new Error('database unavailable'));

    const response = await GET(request());

    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ error: 'Discovery alert preferences are temporarily unavailable.' });
  });

  it('rejects malformed preferences before opening a transaction', async () => {
    const response = await PUT(request({}));

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: 'Invalid alert preferences.' });
    expect(db.$transaction).not.toHaveBeenCalled();
  });

  it('rejects a request for a different account', async () => {
    const response = await PUT(request({ ...validBody, accountId: 'someone-else' }));

    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({ error: 'Your account changed. Reload and try again.' });
    expect(db.$transaction).not.toHaveBeenCalled();
  });

  it('rejects foreign origins before parsing preferences', async () => {
    (validateOrigin as jest.Mock).mockReturnValue(false);

    const response = await PUT(request(validBody));

    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: 'Invalid request origin.' });
    expect(db.$transaction).not.toHaveBeenCalled();
  });

  it('preserves an existing since-date when a preference stays enabled', async () => {
    const enabledSince = new Date('2026-12-01T00:00:00.000Z');
    db.discoveryNotificationPreference.findUnique.mockResolvedValue({
      userId: 'owner',
      productsSince: enabledSince,
      articlesSince: null,
      batchesSince: null,
      digestSince: null,
    });
    db.discoveryNotificationPreference.upsert.mockResolvedValue({
      userId: 'owner',
      productsSince: enabledSince,
      articlesSince: new Date('2026-12-12T00:00:00.000Z'),
      batchesSince: null,
      digestSince: null,
    });
    db.$transaction.mockImplementation(async (fn: (tx: unknown) => Promise<unknown>) =>
      fn({ discoveryNotificationPreference: db.discoveryNotificationPreference }));

    const response = await PUT(request({
      accountId: 'owner',
      preferences: { products: true, articles: true, batches: false, digest: false },
    }));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      accountId: 'owner',
      preferences: { products: true, articles: true, batches: false, digest: false },
    });
    const upsert = db.discoveryNotificationPreference.upsert.mock.calls[0][0];
    expect(upsert.where).toEqual({ userId: 'owner' });
    expect(upsert.create).toMatchObject({ userId: 'owner', productsSince: enabledSince, batchesSince: null });
    expect(upsert.create.articlesSince).toBeInstanceOf(Date);
    expect(upsert.update).toEqual({
      productsSince: enabledSince,
      articlesSince: expect.any(Date),
      batchesSince: null,
      digestSince: null,
    });
  });
});
