import prisma from '@/lib/prisma';

type Ranking = { name: string; views: number };
export type DiscoveryInsights = {
  visitors: number | null;
  identifiedViews: number;
  visits: number;
  whatsappVisits: number;
  sources: Ranking[];
  businesses: Ranking[];
  daily: { day: string; profiles: number; products: number; clicks: number }[];
};

export async function discoveryInsights(since: Date, now: Date) {
  // Only aggregates leave Postgres. Prisma stores createdAt as a UTC timestamp.
  const [row] = await prisma.$queryRaw<{ report: DiscoveryInsights }[]>`
    WITH events AS (
      SELECT *, kind IN ('profile_view','item_view') AS viewed
      FROM discovery_events
      WHERE "createdAt" >= ${since}::timestamp AND "createdAt" <= ${now}::timestamp
    ), visits AS (
      SELECT "dailySession", bool_or(whatsapp AND kind='contact_click') AS contacted
      FROM events WHERE "dailySession" IS NOT NULL AND whatsapp IS NOT NULL
      GROUP BY "dailySession" HAVING bool_or(viewed)
    ), channels AS (
      SELECT coalesce(source,'Unattributed') AS name, count(*) AS views
      FROM events WHERE viewed GROUP BY 1
    ), leaders AS (
      SELECT coalesce(s.name,p.name) AS name, count(*) AS views
      FROM events e
      LEFT JOIN suppliers s ON s.id=e."supplierId"
      LEFT JOIN discovery_prospects p ON p.id=e."prospectId"
      WHERE e.kind='profile_view' AND coalesce(s.name,p.name) IS NOT NULL
      GROUP BY e."supplierId",e."prospectId",s.name,p.name
      ORDER BY views DESC, name LIMIT 5
    ), days AS (
      SELECT to_char(d,'YYYY-MM-DD') AS day,
        count(*) FILTER (WHERE kind='profile_view') AS profiles,
        count(*) FILTER (WHERE kind='item_view') AS products,
        count(*) FILTER (WHERE kind='contact_click') AS clicks
      FROM generate_series(date_trunc('day',${since}::timestamp),
        date_trunc('day',${now}::timestamp),interval '1 day') d
      LEFT JOIN events ON events."createdAt"::date=d::date GROUP BY d
    )
    SELECT json_build_object(
      'visitors', (SELECT nullif(count(DISTINCT "visitorHash"),0) FROM events WHERE viewed),
      'identifiedViews', (SELECT count("visitorHash") FROM events WHERE viewed),
      'visits', (SELECT count(*) FROM visits),
      'whatsappVisits', (SELECT count(*) FROM visits WHERE contacted),
      'sources', coalesce((SELECT json_agg(channels ORDER BY views DESC,name) FROM channels),'[]'),
      'businesses', coalesce((SELECT json_agg(leaders ORDER BY views DESC,name) FROM leaders),'[]'),
      'daily', (SELECT json_agg(days ORDER BY day) FROM days)
    ) AS report
  `;
  return row.report;
}
