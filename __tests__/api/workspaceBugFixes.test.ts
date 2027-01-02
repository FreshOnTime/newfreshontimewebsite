import { POST } from '@/app/api/admin/blogs/route';
import { PUT } from '@/app/api/admin/blogs/[id]/route';
import { POST as growth } from '@/app/api/admin/growth/route';
import { PATCH as profile } from '@/app/api/profile/route';
import { PUT as supplier } from '@/app/api/admin/suppliers/[id]/route';
import { blogSlug } from '@/lib/blogSlug';
import { inputIssue } from '@/lib/inputIssue';
import { logAuditAction } from '@/lib/middleware/adminAuth';
import prisma from '@/lib/prisma';
import { z } from 'zod';

jest.mock('next/cache', () => ({ unstable_cache: (fn: unknown) => fn, revalidatePath: jest.fn(), revalidateTag: jest.fn() }));
jest.mock('@/lib/jwt', () => ({ verifyToken: () => ({ userId: 'member-1', type: 'access' }) }));
jest.mock('@/lib/claimService', () => ({ approveClaim: jest.fn(), ClaimError: class extends Error { constructor(message: string, public status = 409) { super(message); } } }));
jest.mock('@/lib/services/businessDelivery', () => ({ deliverAfterCommit: jest.fn() }));
jest.mock('@/lib/middleware/adminAuth', () => ({ requireAdminSimple: (fn: unknown) => fn, requireAdmin: (fn: unknown) => fn, logAuditAction: jest.fn(), validateOrigin: () => true }));
jest.mock('@/lib/prisma', () => {
  const db: Record<string, unknown> = {
    blog: { findFirst: jest.fn(), create: jest.fn(), update: jest.fn() },
    user: { findFirst: jest.fn(), findUnique: jest.fn(), update: jest.fn() },
    supplier: { findUnique: jest.fn(), findFirst: jest.fn(), updateMany: jest.fn(), findUniqueOrThrow: jest.fn() },
    businessClaim: { updateMany: jest.fn(), findUnique: jest.fn(), count: jest.fn() },
    discoveryProspect: { update: jest.fn() }, auditLog: { create: jest.fn() }, growthPlan: { upsert: jest.fn() },
  };
  db.$transaction = (run: (tx: unknown) => unknown) => run(db);
  return { __esModule: true, default: db };
});

const db = prisma as unknown as Record<string, Record<string, jest.Mock>>;
const req = (body: object) => Object.assign(new Request('https://freshpick.lk/api', { method: 'POST', body: JSON.stringify(body) }), { user: { userId: 'admin-1', firstName: 'Test' }, cookies: { get: () => ({ value: 'token' }) } }) as never;
const params = { params: Promise.resolve({ id: 'row-1' }) };
const article = { title: 'Market notes', excerpt: 'Ideas for everyday cooking.', content: 'A sufficiently long article about good ingredients and everyday cooking.' };
beforeEach(() => jest.clearAllMocks());

describe('journal slugs', () => {
  it.each([['My Post / Two', 'my-post-two'], ['ශ්‍රී ලංකා කෑම', ''], [' Kottu & Roti! ', 'kottu-roti']])('turns %s into "%s"', (text, slug) => expect(blogSlug(text)).toBe(slug));

  it('gives a Sinhala title a working address', async () => {
    db.blog.findFirst.mockResolvedValue(null);
    db.blog.create.mockImplementation(({ data }) => ({ ...data, id: 'row-1' }));
    expect((await POST(req({ ...article, title: 'ශ්‍රී ලංකා කෑම' }))).status).toBe(201);
    expect(db.blog.create.mock.calls[0][0].data.slug).toMatch(/^story-[0-9a-f]{8}$/);
  });

  it('avoids the slugs of deleted articles and records the change as a journal article', async () => {
    db.blog.findFirst.mockResolvedValueOnce({ id: 'deleted' }).mockResolvedValueOnce(null);
    db.blog.create.mockImplementation(({ data }) => ({ ...data, id: 'row-1' }));
    await POST(req(article));
    expect(db.blog.findFirst.mock.calls[0][0].where).toEqual({ slug: 'market-notes' });
    expect(db.blog.create.mock.calls[0][0].data.slug).toBe('market-notes-1');
    expect((logAuditAction as jest.Mock).mock.calls[0][2]).toBe('blog');
  });

  it('refuses a slug that would be empty', async () => {
    db.blog.findFirst.mockResolvedValue({ id: 'row-1', slug: 'market-notes' });
    expect((await PUT(req({ slug: '///' }), params as never)).status).toBe(400);
    expect(db.blog.update).not.toHaveBeenCalled();
  });
});

it('names the field that failed', async () => {
  const response = await POST(req({ ...article, title: 'Hey' }));
  expect(await response.json()).toMatchObject({ error: 'Title needs at least 5 characters.' });
  const parsed = z.object({ note: z.string().refine(() => false, 'Write a better note') }).safeParse({ note: 'x' });
  expect(parsed.success ? '' : inputIssue(parsed.error)).toBe('Write a better note');
});

describe('account details', () => {
  const current = { email: 'me@example.com', phoneNumber: '+94770000002', isBanned: false, supabaseAuthId: null };
  beforeEach(() => { db.user.findFirst.mockResolvedValue(null); db.user.findUnique.mockResolvedValue(current); db.user.update.mockResolvedValue({ id: 'member-1' }); });
  it.each([{ email: 'nonsense', phoneNumber: current.phoneNumber }, { email: current.email, phoneNumber: 'not a phone' }])('refuses sign-in details that would lock the person out: %j', async change => {
    expect((await profile(req({ firstName: 'Nimal', ...change }))).status).toBe(400);
    expect(db.user.update).not.toHaveBeenCalled();
  });
  it('does not block a name change because of an older phone format', async () => {
    db.user.findUnique.mockResolvedValue({ ...current, phoneNumber: '12345' });
    expect((await profile(req({ firstName: 'Nimal', email: current.email, phoneNumber: '12345' }))).status).toBe(200);
  });
});

describe('growth reviews', () => {
  const reject = { action: 'claim', id: 'claim-1', version: '2027-01-02T00:00:00.000Z', decision: 'rejected', notes: 'No evidence', confirmed: false };
  it.each([[0, 1], [1, 0]])('with %i other pending claims, clears the waiting flag %i times', async (pending, updates) => {
    db.businessClaim.updateMany.mockResolvedValue({ count: 1 });
    db.businessClaim.findUnique.mockResolvedValue({ prospectId: 'listing-1' });
    db.businessClaim.count.mockResolvedValue(pending);
    expect((await growth(req(reject))).status).toBe(200);
    expect(db.discoveryProspect.update).toHaveBeenCalledTimes(updates);
  });
  it('explains a missing expiry date', async () => {
    const response = await growth(req({ action: 'plan', supplierId: 's-1', tier: 'growth', expiresAt: null, notes: 'Paid' }));
    expect(response.status).toBe(400);
    expect((await response.json()).error).toContain('expiry date');
  });
});

describe('business records without a phone or city', () => {
  const row = { id: 'row-1', name: 'Kandy Bakes', contactName: 'Kandy Bakes', email: null, phone: '', city: null, reviewVersion: 0, applicationStatus: 'pending', paymentTerms: 'net_30', status: 'inactive' };
  const body = { name: 'Kandy Bakes Co', phone: '', address: { street: '', city: '', state: '', zipCode: '', country: 'Sri Lanka' } };
  beforeEach(() => { db.supplier.updateMany.mockResolvedValue({ count: 1 }); db.supplier.findUniqueOrThrow.mockResolvedValue(row); });
  it('can be edited', async () => {
    db.supplier.findUnique.mockResolvedValue(row);
    expect((await supplier(req(body), params as never)).status).toBe(200);
  });
  it('cannot lose a number already on file', async () => {
    db.supplier.findUnique.mockResolvedValue({ ...row, phone: '+94771234567' });
    expect((await supplier(req(body), params as never)).status).toBe(400);
    expect(db.supplier.updateMany).not.toHaveBeenCalled();
  });
});
