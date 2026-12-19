import { createHash } from 'node:crypto';
import prisma from '@/lib/prisma';

export function dailySessionKey(session: string, supplierId: string, day: string) {
  return createHash('sha256').update(JSON.stringify([session, supplierId, day])).digest('hex');
}

export async function contactSessions(supplierId: string, since: Date) {
  // Count once per seller, tab and UTC day. Legacy rows cannot be grouped reliably.
  const [counts] = await prisma.$queryRaw<{ views: number; contacts: number }[]>`
    SELECT count(*)::int AS views, count(*) FILTER (WHERE contacted)::int AS contacts
    FROM (
      SELECT "dailySession", bool_or(kind = 'contact_click') AS contacted
      FROM discovery_events
      WHERE "supplierId" = ${supplierId} AND "createdAt" >= ${since} AND "dailySession" IS NOT NULL
      GROUP BY "dailySession"
      HAVING bool_or(kind IN ('profile_view','item_view'))
    ) sessions`;
  return { ...counts, rate: counts.views ? Math.round(1000 * counts.contacts / counts.views) / 10 : null };
}
