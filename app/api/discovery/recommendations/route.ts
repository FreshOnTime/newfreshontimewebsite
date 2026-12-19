import { z } from 'zod';
import prisma from '@/lib/prisma';
import { requireAuth } from '@/lib/auth';
import { growthReply as reply } from '@/lib/growthAccess';
import { checkRateLimit, validateOrigin } from '@/lib/middleware/adminAuth';
import { foodPreferenceInput, recommendationWhere } from '@/lib/foodPreferences';

const input = z.object({ accountId: z.string(), preferences: foodPreferenceInput }).strict();

async function recommendations(userId: string) {
  const stored = await prisma.foodPreferences.findUnique({
    where: { userId }, select: { town: true, kinds: true },
  });
  const preferences = foodPreferenceInput.parse(stored ?? { town: '', kinds: [] });
  const items = await prisma.makerItem.findMany({
    where: recommendationWhere(preferences),
    orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
    select: {
      id: true, name: true, kind: true, slug: true,
      supplier: { select: { name: true, makerHandle: true, makerTown: true } },
    },
    take: 6,
  });
  return reply({ accountId: userId, preferences, items });
}

export const GET = requireAuth(async req => {
  try { return await recommendations(req.user!.userId); }
  catch { return reply({ error: 'Could not load your picks.' }, 503); }
});

export const PUT = requireAuth(async req => {
  const userId = req.user!.userId;
  if (!validateOrigin(req)) return reply({ error: 'Invalid origin.' }, 403);
  if (!checkRateLimit('food-preferences:' + userId, 30, 60000)) return reply({ error: 'Try again in a minute.' }, 429);
  const body = input.safeParse(await req.json().catch(() => null));
  if (!body.success) return reply({ error: 'Check the town and food categories.' }, 400);
  if (body.data.accountId !== userId) return reply({ error: 'Account changed. Refresh the page.' }, 409);
  const choice = body.data.preferences;
  try {
    if (choice.town || choice.kinds.length) {
      await prisma.foodPreferences.upsert({
        where: { userId }, create: { userId, ...choice }, update: choice,
      });
    } else {
      await prisma.foodPreferences.deleteMany({ where: { userId } });
    }
    return await recommendations(userId);
  } catch { return reply({ error: 'Could not refresh your picks. Please retry.' }, 503); }
});
