import type { NextRequest } from 'next/server';
import { GET, POST } from '@/app/api/discovery/passport/route';
import { POST as vote } from '@/app/api/discovery/votes/route';
import { POST as collection } from '@/app/api/discovery/collections/route';
import prisma from '@/lib/prisma';
jest.mock('@/lib/auth', () => ({ requireAuth: (handler: unknown) => handler }));
jest.mock('@/lib/middleware/adminAuth', () => ({ validateOrigin: () => true, checkRateLimit: () => true }));
jest.mock('@/lib/prisma', () => ({
  __esModule: true,
  default: {
    foodPassport: { findUnique: jest.fn(), updateMany: jest.fn(), deleteMany: jest.fn() },
    discoveryCollection: { findFirst: jest.fn(), updateMany: jest.fn() },
    supplier: { findMany: jest.fn() },
    discoveryProspect: { findMany: jest.fn() },
    discoveryContent: { findMany: jest.fn() },
    collectionVote: { upsert: jest.fn(), findUnique: jest.fn(), groupBy: jest.fn(), deleteMany: jest.fn() },
    $transaction: jest.fn(),
  },
}));
const db = jest.mocked(prisma);
const accountId = 'owner',
  token = 'a'.repeat(64),
  href = '/food-atlas/kottu',
  id = 'fac25f5a-ad1b-4121-bd65-4bc885ce4deb';
function request(data: object = {}) {
  return Object.assign(
    new Request('http://localhost/api/discovery', {
      method: 'POST',
      body: JSON.stringify({ accountId, ...data }),
    }),
    { user: { userId: accountId, role: 'customer' } },
  ) as unknown as NextRequest;
}
beforeEach(() => {
  jest.clearAllMocks();
  (db.$transaction as jest.Mock).mockImplementation((fn) => fn(db));
  for (const find of [db.supplier.findMany, db.discoveryProspect.findMany, db.discoveryContent.findMany])
    (find as jest.Mock).mockResolvedValue([]);
});
it('reads only the session owner and refuses overwrites or deletes using stale versions', async () => {
  db.foodPassport.findUnique.mockResolvedValue(null);
  const res = await GET(request(), {});
  expect(res.headers.get('cache-control')).toContain('no-store');
  expect(db.foodPassport.findUnique).toHaveBeenCalledWith(
    expect.objectContaining({ where: { userId: accountId } }),
  );
  const save = { action: 'save', entries: [], version: id };
  expect((await POST(request({ ...save, accountId: 'other' }), {})).status).toBe(409);
  expect(db.foodPassport.updateMany).not.toHaveBeenCalled();
  db.foodPassport.updateMany.mockResolvedValue({ count: 0 });
  db.foodPassport.deleteMany.mockResolvedValue({ count: 0 });
  expect((await POST(request(save), {})).status).toBe(409);
  expect((await POST(request({ action: 'delete', version: id }), {})).status).toBe(409);
  expect(db.foodPassport.updateMany).toHaveBeenCalledWith(
    expect.objectContaining({ where: { userId: accountId, version: id } }),
  );
  expect(db.foodPassport.deleteMany).toHaveBeenCalledWith({ where: { userId: accountId, version: id } });
});
it('rejects revoked links, wrong accounts and unpublished picks, even when the path is saved', async () => {
  expect((await vote(request({ accountId: 'other', token, href }), {})).status).toBe(409);
  expect(db.$transaction).not.toHaveBeenCalled();
  db.discoveryCollection.findFirst.mockResolvedValue(null);
  expect((await vote(request({ token, href }), {})).status).toBe(404);
  (db.discoveryCollection.findFirst as jest.Mock).mockResolvedValue({ id, hrefs: [href] });
  expect((await vote(request({ token, href }), {})).status).toBe(404);
  expect(db.collectionVote.upsert).not.toHaveBeenCalled();
});
it('keeps a single replaceable choice per member and only returns totals and their own vote', async () => {
  (db.discoveryCollection.findFirst as jest.Mock).mockResolvedValue({ id, hrefs: [href] });
  (db.discoveryContent.findMany as jest.Mock).mockResolvedValue([{ slug: 'kottu', title: 'Kottu' }]);
  (db.collectionVote.groupBy as jest.Mock).mockResolvedValue([{ href, _count: 2 }]);
  db.collectionVote.findUnique.mockResolvedValue({ userId: accountId, collectionId: id, href });
  const result = await vote(request({ token, href }), {});
  expect(await result.json()).toEqual({ accountId, mine: href, totals: { [href]: 2 } });
  const key = { collectionId: id, userId: accountId };
  expect(db.collectionVote.upsert).toHaveBeenCalledWith({
    where: { collectionId_userId: key },
    create: { ...key, href },
    update: { href },
  });
  await vote(request({ token, href: null }), {});
  expect(db.collectionVote.deleteMany).toHaveBeenCalledWith({ where: key });
});
it('clears votes on revocation only after matching owner and version', async () => {
  const revoke = { action: 'share', enabled: false, id, version: '2026-01-05T00:00:00.000Z' };
  db.discoveryCollection.updateMany.mockResolvedValueOnce({ count: 0 }).mockResolvedValueOnce({ count: 1 });
  expect((await collection(request(revoke), {})).status).toBe(409);
  expect(db.collectionVote.deleteMany).not.toHaveBeenCalled();
  expect((await collection(request(revoke), {})).status).toBe(200);
  expect(db.collectionVote.deleteMany).toHaveBeenCalledWith({ where: { collectionId: id } });
});
