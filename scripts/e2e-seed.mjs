/**
 * Isolated browser fixtures for Playwright.
 *
 * Like the visual-review seed, this refuses to run anywhere except a local
 * database named freshpick_test. All records are fictional and idempotent.
 */
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import assert from 'node:assert/strict';

const url = new URL(process.env.DATABASE_URL || 'postgresql://invalid');
assert.equal(url.hostname, 'localhost', 'E2E fixtures require local PostgreSQL');
assert.equal(url.pathname, '/freshpick_test', 'E2E fixtures require the dedicated test database');
assert.equal(process.env.FRESHPICK_E2E_FIXTURES, '1', 'Explicit e2e fixture opt-in required');

const password = process.env.E2E_FIXTURE_PASSWORD || 'E2eFixtureOnly123!';
const customerEmail = 'e2e-customer@example.invalid';
const adminEmail = 'e2e-admin@example.invalid';
const makerEmail = 'e2e-maker@example.invalid';
const makerHandle = 'e2e-review-bakery';

const db = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash(password, 10);

  const supplier = await db.supplier.upsert({
    where: { makerHandle },
    update: {
      name: 'E2E review bakery',
      makerPublished: true,
      applicationStatus: 'approved',
      status: 'active',
      businessType: 'bakery',
    },
    create: {
      name: 'E2E review bakery',
      contactName: 'Test maker',
      email: makerEmail,
      phone: '+12025550101',
      makerHandle,
      makerPublished: true,
      makerBio: 'A fictional test business used only by browser tests. Not a real shop.',
      makerTown: 'Test town',
      makerWhatsApp: '+12025550101',
      makerFulfilment: 'Pickup',
      applicationStatus: 'approved',
      status: 'active',
      businessType: 'bakery',
      businessSpecialties: ['bread-pastries', 'food-hampers'],
    },
  });

  const makerUser = await db.user.upsert({
    where: { email: makerEmail },
    update: { role: 'supplier', supplierId: supplier.id, isEmailVerified: true },
    create: {
      firstName: 'Test',
      lastName: 'Maker',
      email: makerEmail,
      passwordHash,
      role: 'supplier',
      supplierId: supplier.id,
      isEmailVerified: true,
    },
  });

  await db.user.upsert({
    where: { email: customerEmail },
    update: { role: 'customer', isEmailVerified: true, isBanned: false },
    create: {
      firstName: 'Test',
      lastName: 'Customer',
      email: customerEmail,
      passwordHash,
      role: 'customer',
      isEmailVerified: true,
    },
  });

  await db.user.upsert({
    where: { email: adminEmail },
    update: { role: 'admin', isEmailVerified: true, isBanned: false },
    create: {
      firstName: 'Test',
      lastName: 'Admin',
      email: adminEmail,
      passwordHash,
      role: 'admin',
      isEmailVerified: true,
    },
  });

  const item = await db.makerItem.upsert({
    where: { supplierId_slug: { supplierId: supplier.id, slug: 'e2e-review-loaf' } },
    update: { published: true, name: 'E2E review loaf' },
    create: {
      supplierId: supplier.id,
      slug: 'e2e-review-loaf',
      name: 'E2E review loaf',
      description: 'Test listing, not for sale. Used to verify maker discovery pages.',
      kind: 'Bakery',
      price: 850,
      madeToOrder: true,
      published: true,
    },
  });

  await db.makerItem.upsert({
    where: { supplierId_slug: { supplierId: supplier.id, slug: 'e2e-review-rolls' } },
    update: { published: true },
    create: {
      supplierId: supplier.id,
      slug: 'e2e-review-rolls',
      name: 'E2E review rolls',
      description: 'Second fixture listing.',
      kind: 'Bakery',
      price: 450,
      madeToOrder: false,
      published: true,
    },
  });

  await db.makerBatch.upsert({
    where: { id: 'e2e-review-batch' },
    update: {},
    create: {
      id: 'e2e-review-batch',
      itemId: item.id,
      note: 'Test pickup note — not a real location.',
      price: 850,
      cutoff: new Date(Date.now() + 86_400_000),
      readyAt: new Date(Date.now() + 172_800_000),
    },
  });

  await db.liveVendor.upsert({
    where: { supplierId: supplier.id },
    update: { approval: 'approved', location: 'Fictional test stop', area: 'Test town' },
    create: {
      supplierId: supplier.id,
      kind: 'truck',
      approval: 'approved',
      reviewedBy: 'fixture-admin',
      reviewedAt: new Date(),
      location: 'Fictional test stop',
      area: 'Test town',
      latitude: 6.9,
      longitude: 79.9,
      note: 'Isolated fixture, not a real serving location',
      checkedInAt: new Date(),
      servingUntil: new Date(Date.now() + 6 * 3_600_000),
    },
  });

  await db.blog.upsert({
    where: { slug: 'e2e-review-story' },
    update: { published: true },
    create: {
      supplierId: supplier.id,
      authorId: makerUser.id,
      slug: 'e2e-review-story',
      title: 'A morning in the e2e test kitchen',
      category: 'Behind the business',
      featuredImage: { url: '/images/editorial/market-crates.webp', alt: 'Test editorial image' },
      excerpt: 'A fictional article used only by browser tests.',
      content: '## Starting early\n\nThis test text exercises the reading column. It is not a reported story.',
      published: true,
      publishedAt: new Date(),
      makerItems: { create: { itemId: item.id } },
    },
  });

  await db.discoveryContent.upsert({
    where: { kind_slug: { kind: 'event', slug: 'e2e-review-event' } },
    update: { published: true },
    create: {
      kind: 'event',
      slug: 'e2e-review-event',
      title: 'E2E review food event',
      category: 'Workshop',
      summary: 'Fictional event used only in browser testing.',
      body: 'Test content, not a real event.',
      sourceUrl: 'https://example.org/fixture',
      sourceName: 'Test fixture',
      location: 'Test venue',
      startsAt: new Date(Date.now() + 86_400_000),
      endsAt: new Date(Date.now() + 90_000_000),
      published: true,
      publishedAt: new Date(),
      relatedDishes: ['kottu'],
    },
  });

  console.log('E2E fixtures ready');
}

main()
  .finally(() => db.$disconnect())
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
