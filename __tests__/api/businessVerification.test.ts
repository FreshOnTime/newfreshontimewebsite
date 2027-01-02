import { NextRequest } from 'next/server';
import { GET } from '@/app/api/auth/verify/route';
import { POST } from '@/app/api/auth/resend-verification/route';
import { GET as sweep } from '@/app/api/cron/email-outbox/route';
import { makeVerification } from '@/lib/services/verificationLink';
import { processEmailOutbox } from '@/lib/services/emailOutboxService';
import { verifyToken } from '@/lib/auth';
import prisma from '@/lib/prisma';

jest.mock('@/lib/prisma', () => ({ __esModule: true, default: {
  $transaction: jest.fn(), user: { findUnique: jest.fn(), updateMany: jest.fn() },
  emailToken: { findUnique: jest.fn(), findMany: jest.fn(), deleteMany: jest.fn(), create: jest.fn() },
  emailOutbox: { upsert: jest.fn(), create: jest.fn() },
} }));
jest.mock('@/lib/auth', () => ({ verifyToken: jest.fn() }));
jest.mock('@/lib/services/emailOutboxService', () => ({ processEmailOutbox: jest.fn() }));
jest.mock('@/lib/supabaseAuth', () => ({}));
const db = prisma as unknown as {
  $transaction: jest.Mock;
  user: Record<string, jest.Mock>;
  emailToken: Record<string, jest.Mock>;
  emailOutbox: Record<string, jest.Mock>;
};
const email = 'owner@example.invalid';
const owner = { email, supplierId: 'shop', isEmailVerified: false, isBanned: false, supabaseAuthId: null };
const request = () => new Request('https://example.invalid/api/auth/resend-verification', {
  method: 'POST', headers: { 'X-FreshPick-Action': 'verify-email' },
}) as NextRequest;
beforeEach(() => {
  jest.clearAllMocks();
  db.$transaction.mockImplementation(fn => fn(db));
  (verifyToken as jest.Mock).mockResolvedValue({ userId: 'owner' });
  db.user.findUnique.mockResolvedValue(owner);
  db.emailToken.findMany.mockResolvedValue([]);
  db.emailOutbox.create.mockResolvedValue({ id: 'outbox' });
});
it('does not send without a session or during the persistent cooldown', async () => {
  (verifyToken as jest.Mock).mockResolvedValueOnce(null);
  expect((await POST(request())).status).toBe(401);
  db.emailToken.findMany.mockResolvedValue([{ createdAt: new Date() }]);
  expect((await POST(request())).status).toBe(429);
  expect(db.emailToken.create).not.toHaveBeenCalled();
});
it('uses the stored address and reports deferred delivery honestly', async () => {
  (processEmailOutbox as jest.Mock).mockResolvedValue({ sent: 0, failed: 1 });
  expect((await POST(request())).status).toBe(202);
  expect(db.emailOutbox.create).toHaveBeenCalledWith(expect.objectContaining({
    data: expect.objectContaining({ recipient: email, dedupeKey: expect.stringMatching(/^verification:verify-/) }),
  }));
  expect(processEmailOutbox).toHaveBeenCalledWith(1, 'outbox');
});
it('rejects an expired link or a link for a previous email address', async () => {
  const { token, data } = await makeVerification('owner', email);
  const req = new Request('https://example.invalid/api/auth/verify?token=' + token) as NextRequest;
  db.emailToken.findUnique.mockResolvedValueOnce({ ...data, expiresAt: new Date(0), user: owner })
    .mockResolvedValueOnce({ ...data, user: { ...owner, email: 'changed@example.invalid' } });
  expect((await GET(req)).status).toBe(400);
  expect((await GET(req)).status).toBe(400);
  expect(db.user.updateMany).not.toHaveBeenCalled();
});
it('queues the latest approval once even when verification follows review', async () => {
  const { token, data } = await makeVerification('owner', email);
  db.emailToken.findUnique.mockResolvedValue({ ...data, user: owner });
  db.emailToken.deleteMany.mockResolvedValueOnce({ count: 1 }).mockResolvedValue({ count: 0 });
  db.user.updateMany.mockResolvedValue({ count: 1 });
  db.user.findUnique.mockResolvedValue({ supplier: { id: 'shop', applicationStatus: 'approved', reviewVersion: 3 } });
  const req = new Request('https://example.invalid/api/auth/verify?token=' + token) as NextRequest;
  expect((await GET(req)).status).toBe(200);
  expect((await GET(req)).status).toBe(400);
  expect(db.emailOutbox.upsert).toHaveBeenCalledTimes(1);
  expect(db.emailOutbox.upsert).toHaveBeenCalledWith(expect.objectContaining({
    create: expect.objectContaining({ dedupeKey: 'business-review:shop:3:owner', recipient: email,
      subject: 'FreshPick business application: approved' }),
  }));
});
it('protects scheduled retries and drains more than two messages', async () => {
  const old = process.env.CRON_SECRET;
  try {
    process.env.CRON_SECRET = 'test-only';
    expect((await sweep(new Request('https://example.invalid'))).status).toBe(401);
    expect(processEmailOutbox).not.toHaveBeenCalled();
    (processEmailOutbox as jest.Mock).mockResolvedValueOnce({ sent: 2, failed: 0 }).mockResolvedValue({ sent: 1, failed: 0 });
    const res = await sweep(new Request('https://example.invalid', { headers: { authorization: 'Bearer test-only' } }));
    expect(await res.json()).toEqual({ sent: 3, failed: 0 });
  } finally {
    if (old === undefined) delete process.env.CRON_SECRET;
    else process.env.CRON_SECRET = old;
  }
});

it('sends only a branded verification link before disclosing an approval', async () => {
  const { queueOwnerVerification } = await import('@/lib/services/businessDelivery');
  expect(await queueOwnerVerification(prisma, 'owner', email)).toBe('outbox');
  const message = db.emailOutbox.create.mock.calls[0][0].data;
  expect(message.recipient).toBe(email);
  expect(message.html).toMatch(/auth\/verify\?token=[a-f0-9]{64}/);
  expect(message.html).toContain('email-logo-light.png');
  expect(message.html).not.toContain('Status: Approved');
});
