/**
 * Real-database concurrency checks for growth invariants.
 * Refuses any database other than localhost/freshpick_test.
 */
const { PrismaClient, Prisma } = require('@prisma/client');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');

const url = new URL(process.env.DATABASE_URL || 'postgresql://invalid');
assert.equal(url.hostname, 'localhost');
assert.equal(url.pathname, '/freshpick_test');
assert.equal(url.searchParams.get('schema'), 'public');

const db = new PrismaClient();
const suffix = randomUUID();
const ids = { users: [], items: [] };

async function main() {
  const index = await db.$queryRaw`
    SELECT indexname FROM pg_indexes
    WHERE schemaname = current_schema() AND indexname = 'business_claims_one_verified'`;
  assert.equal(index.length, 1);

  const supplier = await db.supplier.create({
    data: {
      name: 'Growth integrity fixture',
      contactName: 'Fixture',
      phone: `+1${suffix.replaceAll('-', '').slice(0, 10)}`,
      status: 'active',
      applicationStatus: 'approved',
      makerPublished: true,
      makerHandle: `integrity-${suffix.slice(0, 8)}`,
    },
  });
  ids.supplier = supplier.id;
  await db.growthPlan.create({ data: { supplierId: supplier.id, tier: 'free' } });

  for (let n = 0; n < 4; n += 1) {
    const item = await db.makerItem.create({
      data: {
        supplierId: supplier.id,
        slug: `integrity-${n}-${suffix.slice(0, 8)}`,
        name: `Integrity listing ${n}`,
        description: 'Concurrency fixture',
        kind: 'Bakery',
        published: true,
      },
    });
    ids.items.push(item.id);
    await db.wholesaleListing.create({
      data: {
        itemId: item.id,
        moq: 1,
        unit: 'pack',
        leadDays: 1,
        terms: 'Fixture terms',
        published: n < 2,
      },
    });
  }

  const publish = (itemId) => db.$transaction(async (tx) => {
    const published = await tx.wholesaleListing.count({
      where: { published: true, item: { supplierId: supplier.id } },
    });
    if (published >= 3) return 'limit';
    await tx.wholesaleListing.update({ where: { itemId }, data: { published: true } });
    return 'ok';
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable, timeout: 20_000 });

  const races = await Promise.allSettled([publish(ids.items[2]), publish(ids.items[3])]);
  const published = await db.wholesaleListing.count({
    where: { published: true, item: { supplierId: supplier.id } },
  });
  assert.ok(published <= 3, `free-tier publish race left ${published} published listings`);
  const admitted = races.filter((result) => result.status === 'fulfilled' && result.value === 'ok');
  assert.equal(admitted.length, published - 2);

  const prospect = await db.discoveryProspect.create({
    data: {
      id: `integrity-${suffix}`,
      name: 'Integrity prospect',
      category: 'Bakery',
      sourceUrl: 'https://example.invalid/integrity',
    },
  });
  ids.prospect = prospect.id;
  for (let n = 0; n < 2; n += 1) {
    const user = await db.user.create({ data: { firstName: `Claimant ${n}`, role: 'customer' } });
    ids.users.push(user.id);
    const claim = await db.businessClaim.create({
      data: { userId: user.id, prospectId: prospect.id, evidence: `Fixture evidence ${n}` },
    });
    ids.claims = ids.claims || [];
    ids.claims.push(claim.id);
  }

  const verify = (id) => db.businessClaim.updateMany({
    where: { id, status: 'pending' },
    data: { status: 'verified', reviewNotes: 'Concurrent fixture review' },
  });
  await Promise.allSettled(ids.claims.map((id) => verify(id)));
  const verified = await db.businessClaim.count({
    where: { prospectId: prospect.id, status: 'verified' },
  });
  assert.equal(verified, 1);
  const stillPending = await db.businessClaim.count({
    where: { prospectId: prospect.id, status: 'pending' },
  });
  assert.equal(stillPending, 1);
  console.log('Growth integrity: one verified claim per prospect and free-tier publish quota held under concurrency.');
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (ids.prospect) await db.discoveryProspect.delete({ where: { id: ids.prospect } }).catch(() => undefined);
    if (ids.supplier) await db.supplier.delete({ where: { id: ids.supplier } }).catch(() => undefined);
    for (const id of ids.users) await db.user.delete({ where: { id } }).catch(() => undefined);
    await db.$disconnect();
  });
