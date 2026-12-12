import { Prisma } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import prisma from '@/lib/prisma';
import { requireAuth } from '@/lib/auth';
import { validateOrigin, checkRateLimit } from '@/lib/middleware/adminAuth';
import { passportMutation } from '@/lib/passportSync';

export const dynamic = 'force-dynamic';
const reply = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } });
const conflict = () => reply({ error: 'Account or Passport changed. Check the account copy again.' }, 409);
export const GET = requireAuth(async (req) => {
  const userId = req.user!.userId;
  try {
    const copy = await prisma.foodPassport.findUnique({
      where: { userId },
      select: { version: true, entries: true },
    });
    return reply({ accountId: userId, copy });
  } catch {
    return reply({ error: 'Unable to load your Passport.' }, 503);
  }
});

export const POST = requireAuth(async (req) => {
  const userId = req.user!.userId;
  if (!validateOrigin(req)) return reply({ error: 'Invalid origin' }, 403);
  if (!checkRateLimit('passport:' + userId, 30, 60000))
    return reply({ error: 'Too many changes. Please wait a minute.' }, 429);
  const result = passportMutation.safeParse(await req.json().catch(() => null));
  if (!result.success) return reply({ error: 'Check your entries and the 200 stamp limit.' }, 400);
  const data = result.data;
  if (data.accountId !== userId) return conflict();
  try {
    if (data.action === 'delete') {
      const deleted = await prisma.foodPassport.deleteMany({ where: { userId, version: data.version } });
      return deleted.count ? reply({ accountId: userId, copy: null }) : conflict();
    }
    const copy = { entries: data.entries, version: randomUUID() };
    if (data.version === null) await prisma.foodPassport.create({ data: { userId, ...copy } });
    else if (
      !(await prisma.foodPassport.updateMany({ where: { userId, version: data.version }, data: copy })).count
    )
      return conflict();
    return reply({ accountId: userId, copy });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') return conflict();
    return reply({ error: 'Unable to update your Passport. Check the account copy again.' }, 503);
  }
});
