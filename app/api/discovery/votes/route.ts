import { Prisma } from '@prisma/client';
import { z } from 'zod';
import prisma from '@/lib/prisma';
import { requireAuth } from '@/lib/auth';
import { validateOrigin, checkRateLimit } from '@/lib/middleware/adminAuth';
import { shareToken } from '@/lib/discoveryCollections';
import { savedHref } from '@/lib/savedDiscovery';
import { sharedCollection, pollResults } from '@/lib/sharedCollection';

const request = z
  .object({ accountId: z.string(), token: shareToken, href: savedHref.nullable().optional() })
  .strict();
const reply = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } });
export const POST = requireAuth(async (req) => {
  const userId = req.user!.userId;
  if (!validateOrigin(req)) return reply({ error: 'Invalid origin' }, 403);
  if (!checkRateLimit('votes:' + userId, 60, 60000)) return reply({ error: 'Please wait a minute.' }, 429);
  const parsed = request.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return reply({ error: 'Invalid vote.' }, 400);
  const { accountId, token, href } = parsed.data;
  if (accountId !== userId) return reply({ error: 'Account changed.' }, 409);
  try {
    const result = await prisma.$transaction(
      async (tx) => {
        const collection = await sharedCollection(tx, token);
        if (!collection) return null;
        const { id: collectionId, options } = collection;
        const key = { collectionId, userId };
        const where = { collectionId_userId: key };
        const visible = (value: string) => options.some((o) => o.href === value);
        if (href === null) await tx.collectionVote.deleteMany({ where: key });
        else if (href !== undefined) {
          if (!visible(href)) return null;
          await tx.collectionVote.upsert({ where, create: { ...key, href }, update: { href } });
        }
        const mine = await tx.collectionVote.findUnique({ where, select: { href: true } });
        return {
          accountId,
          mine: mine && visible(mine.href) ? mine.href : null,
          totals: await pollResults(tx, collectionId, options),
        };
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );
    return result ? reply(result) : reply({ error: 'Link or pick unavailable. Reload this page.' }, 404);
  } catch {
    return reply({ error: 'Unable to update votes. Please retry.' }, 503);
  }
});
