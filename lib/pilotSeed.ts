// Imports use relative paths so the seed script can run outside Next.js.
import { randomUUID } from 'node:crypto';
import type { Prisma, PrismaClient } from '@prisma/client';
import type { PilotBusiness } from '../data/pilotBusinesses';
import { officialHttps } from './businessTypes';
import { areaKey, nameKey, sameBusiness } from './listingMatch';

export const pilotLabel = 'pilot';
export const seedKeyFor = (b: { name: string; area: string }) => `pilot:${nameKey(b.name)}:${areaKey(b.area)}`;
const linkHosts = { website: undefined, instagram: 'instagram.com', facebook: 'facebook.com' } as const;
type LinkField = keyof typeof linkHosts;
const linkFields = Object.keys(linkHosts) as LinkField[];

export type SeedReport = {
  created: string[];
  matched: { name: string; existing: string; filled: string[]; differs: string[] }[];
  unchanged: string[];
  linkedToBusinessPage: string[];
};

/**
 * Adds missing pilot listings as private records and labels existing ones.
 * A second run changes nothing, so admin edits and "Don't list us" answers are kept.
 */
export async function seedPilot(db: PrismaClient, businesses: readonly PilotBusiness[], { dryRun = false } = {}): Promise<SeedReport> {
  return db.$transaction(async tx => {
    const [listings, suppliers] = await Promise.all([
      tx.discoveryProspect.findMany({ select: { id: true, name: true, area: true, products: true, website: true, instagram: true, facebook: true, labels: true, seedKey: true, reviewStatus: true } }),
      tx.supplier.findMany({ select: { id: true, name: true, makerTown: true, city: true } }),
    ]);
    const report: SeedReport = { created: [], matched: [], unchanged: [], linkedToBusinessPage: [] };
    const claimed = new Set<string>();
    for (const business of businesses) {
      const seedKey = seedKeyFor(business);
      const match = listings.find(row => row.seedKey === seedKey)
        ?? listings.find(row => !claimed.has(row.id) && sameBusiness(business, row));
      if (match) {
        claimed.add(match.id);
        if (match.seedKey === seedKey) { report.unchanged.push(business.name); continue; }
        const data: Prisma.DiscoveryProspectUpdateInput = {};
        const filled: string[] = [], differs: string[] = [];
        for (const field of linkFields) {
          const next = business[field];
          if (!next) continue;
          const current = officialHttps(match[field], linkHosts[field]);
          if (!current) { data[field] = next; filled.push(field); }
          else if (current.replace(/\/+$/, '') === new URL(next).href.replace(/\/+$/, '')) continue;
          // Unreviewed links give way to the newer list. A reviewed public link is never replaced here.
          else if (match.reviewStatus === 'approved') differs.push(`${field}: kept ${current}, list has ${next}`);
          else { data[field] = next; differs.push(`${field}: replaced ${current} with ${next}`); }
        }
        if (!match.area) { data.area = business.area; filled.push('area'); }
        // The list's draft description replaces an unreviewed one, never a reviewed one.
        if (business.products && business.products !== match.products && (!match.products || match.reviewStatus !== 'approved')) { data.products = business.products; filled.push('description'); }
        if (!match.labels.includes(pilotLabel)) data.labels = [...match.labels, pilotLabel];
        if (!match.seedKey) data.seedKey = seedKey;
        report.matched.push({ name: business.name, existing: match.name, filled, differs });
        if (!dryRun) await tx.discoveryProspect.update({ where: { id: match.id }, data });
        continue;
      }
      // A registered business already has a page, so the listing is linked to it and never shown twice.
      const supplier = suppliers.find(row => sameBusiness(business, { name: row.name, area: row.makerTown || row.city }));
      if (supplier) report.linkedToBusinessPage.push(business.name);
      report.created.push(business.name);
      const row = {
        id: randomUUID(), name: business.name, category: business.category, area: business.area,
        products: business.products ?? null, website: business.website ?? null, instagram: business.instagram ?? null,
        facebook: business.facebook ?? null, sourceUrl: business.website ?? business.instagram ?? business.facebook ?? '',
        labels: [pilotLabel], seedKey, reviewStatus: 'pending', permissionStatus: 'not_assessed',
        reviewNotes: 'Added from the pilot list. Details and links have not been checked with the business.',
      };
      listings.push(row);
      claimed.add(row.id);
      if (!dryRun) await tx.discoveryProspect.create({ data: { ...row, canonicalSupplierId: supplier?.id } });
    }
    return report;
  }, { isolationLevel: 'Serializable', timeout: 60000, maxWait: 10000 });
}
