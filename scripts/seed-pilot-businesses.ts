// Adds the pilot businesses as private listings. Safe to run more than once.
//   npm run pilot:seed                      writes to DATABASE_URL (local databases only)
//   npm run pilot:seed -- --dry-run         shows what would change
//   npm run pilot:seed -- --confirm-remote  required when DATABASE_URL is not on this machine
import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { pilotBusinesses } from '../data/pilotBusinesses';
import { seedPilot } from '../lib/pilotSeed';

async function main() {
  const args = process.argv.slice(2);
  const unknown = args.filter(arg => !['--dry-run', '--confirm-remote'].includes(arg));
  if (unknown.length) throw new Error('Unknown option: ' + unknown.join(' '));
  if (!process.env.DATABASE_URL) throw new Error('Set DATABASE_URL first.');
  const url = new URL(process.env.DATABASE_URL);
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  const dryRun = args.includes('--dry-run');
  console.log(`Database: ${url.hostname}${url.pathname}${dryRun ? ' (dry run, nothing is written)' : ''}`);
  if (!local && !dryRun && !args.includes('--confirm-remote')) throw new Error('This is not a local database. Add --confirm-remote if you mean it.');
  const db = new PrismaClient();
  try {
    const report = await seedPilot(db, pilotBusinesses, { dryRun });
    console.log(`${pilotBusinesses.length} businesses on the list: ${report.created.length} created, ${report.matched.length} matched an existing listing, ${report.unchanged.length} already added.`);
    for (const match of report.matched) {
      console.log(`  matched "${match.name}" to "${match.existing}"${match.filled.length ? `; filled ${match.filled.join(', ')}` : ''}`);
      for (const difference of match.differs) console.log('    ' + difference);
    }
    if (report.linkedToBusinessPage.length) console.log('Linked to an existing business page: ' + report.linkedToBusinessPage.join(', '));
  } finally {
    await db.$disconnect();
  }
}

main().catch(error => {
  // Never print connection strings.
  console.error(error instanceof Error ? error.message.replace(/postgres(ql)?:\/\/\S+/g, 'postgresql://***') : 'Seed failed.');
  process.exitCode = 1;
});
