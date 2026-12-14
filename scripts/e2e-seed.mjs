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
const customerBEmail = 'e2e-customer-b@example.invalid';
const customerCEmail = 'e2e-customer-c@example.invalid';
const customerDEmail = 'e2e-customer-d@example.invalid';
const customerEEmail = 'e2e-customer-e@example.invalid';
const customerFEmail = 'e2e-customer-f@example.invalid';
const adminEmail = 'e2e-admin@example.invalid';
const makerEmail = 'e2e-maker@example.invalid';
const makerHandle = 'e2e-review-bakery';
const growthBakeryHandle = 'e2e-growth-bakery';
const growthCatererHandle = 'e2e-growth-caterer';
const growthLimitHandle = 'e2e-growth-limit';
const growthPlanHandle = 'e2e-growth-plan';
const moderationHandle = 'e2e-moderation-business';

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

  const customer = await db.user.upsert({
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

  const customerB = await db.user.upsert({
    where: { id: 'e2e-customer-b' },
    update: { role: 'customer', isEmailVerified: true, isBanned: false, email: customerBEmail, passwordHash },
    create: {
      id: 'e2e-customer-b',
      firstName: 'Test',
      lastName: 'Customer B',
      email: customerBEmail,
      passwordHash,
      role: 'customer',
      isEmailVerified: true,
    },
  });

  const customerC = await db.user.upsert({
    where: { id: 'e2e-customer-c' },
    update: { role: 'customer', isEmailVerified: true, isBanned: false, email: customerCEmail, passwordHash },
    create: {
      id: 'e2e-customer-c',
      firstName: 'Test',
      lastName: 'Customer C',
      email: customerCEmail,
      passwordHash,
      role: 'customer',
      isEmailVerified: true,
    },
  });

  const customerD = await db.user.upsert({
    where: { id: 'e2e-customer-d' },
    update: { role: 'customer', isEmailVerified: true, isBanned: false, email: customerDEmail, passwordHash },
    create: {
      id: 'e2e-customer-d',
      firstName: 'Test',
      lastName: 'Customer D',
      email: customerDEmail,
      passwordHash,
      role: 'customer',
      isEmailVerified: true,
    },
  });

  const customerE = await db.user.upsert({
    where: { id: 'e2e-customer-e' },
    update: { role: 'customer', isEmailVerified: true, isBanned: false, email: customerEEmail, passwordHash },
    create: {
      id: 'e2e-customer-e',
      firstName: 'Test',
      lastName: 'Customer E',
      email: customerEEmail,
      passwordHash,
      role: 'customer',
      isEmailVerified: true,
    },
  });

  const customerF = await db.user.upsert({
    where: { id: 'e2e-customer-f' },
    update: { role: 'customer', isEmailVerified: true, isBanned: false, email: customerFEmail, passwordHash },
    create: {
      id: 'e2e-customer-f',
      firstName: 'Test',
      lastName: 'Customer F',
      email: customerFEmail,
      passwordHash,
      role: 'customer',
      isEmailVerified: true,
    },
  });

  async function upsertBusiness(id, handle, name, email, businessType) {
    return db.supplier.upsert({
      where: { id },
      update: {
        name,
        email,
        makerHandle: handle,
        makerPublished: true,
        applicationStatus: 'approved',
        status: 'active',
        businessType,
        makerTown: 'Test town',
        makerWhatsApp: '+12025550101',
        makerFulfilment: 'Pickup',
      },
      create: {
        id,
        name,
        contactName: 'Test business owner',
        email,
        phone: '+12025550101',
        makerHandle: handle,
        makerPublished: true,
        makerBio: 'A fictional test business used only by isolated browser tests.',
        makerTown: 'Test town',
        makerWhatsApp: '+12025550101',
        makerFulfilment: 'Pickup',
        applicationStatus: 'approved',
        status: 'active',
        businessType,
      },
    });
  }

  async function upsertBusinessUser(id, email, supplierId, firstName) {
    return db.user.upsert({
      where: { id },
      update: { role: 'supplier', supplierId, isEmailVerified: true, isBanned: false, email, passwordHash },
      create: {
        id,
        firstName,
        lastName: 'Fixture',
        email,
        passwordHash,
        role: 'supplier',
        supplierId,
        isEmailVerified: true,
      },
    });
  }

  async function upsertItem(id, supplierId, slug, name, kind, price) {
    return db.makerItem.upsert({
      where: { id },
      update: { supplierId, slug, name, kind, price, published: true, moderationBlocked: false },
      create: {
        id,
        supplierId,
        slug,
        name,
        description: 'Fictional isolated fixture listing; not a real product.',
        kind,
        price,
        madeToOrder: true,
        published: true,
      },
    });
  }

  async function upsertWholesale(itemId, { moq, unit, unitPrice, leadDays, terms, published, blocked = false }) {
    return db.wholesaleListing.upsert({
      where: { itemId },
      update: { moq, unit, unitPrice, leadDays, terms, published, blocked },
      create: { itemId, moq, unit, unitPrice, leadDays, terms, published, blocked },
    });
  }

  const growthBakery = await upsertBusiness(
    'e2e-growth-bakery',
    growthBakeryHandle,
    'E2E growth bakery',
    'e2e-growth-bakery@example.invalid',
    'bakery',
  );
  await upsertBusinessUser(
    'e2e-growth-bakery-user',
    'e2e-growth-maker@example.invalid',
    growthBakery.id,
    'E2E growth maker',
  );

  const growthCaterer = await upsertBusiness(
    'e2e-growth-caterer',
    growthCatererHandle,
    'E2E growth caterer',
    'e2e-growth-caterer@example.invalid',
    'caterer',
  );
  await upsertBusinessUser(
    'e2e-growth-caterer-user',
    'e2e-growth-caterer-user@example.invalid',
    growthCaterer.id,
    'E2E growth caterer user',
  );

  const growthLimit = await upsertBusiness(
    'e2e-growth-limit',
    growthLimitHandle,
    'E2E growth limit business',
    'e2e-growth-limit@example.invalid',
    'maker',
  );
  await upsertBusinessUser(
    'e2e-growth-limit-user',
    'e2e-growth-limit-user@example.invalid',
    growthLimit.id,
    'E2E growth limit user',
  );

  const growthPlanBusiness = await upsertBusiness(
    'e2e-growth-plan',
    growthPlanHandle,
    'E2E plan business',
    'e2e-growth-plan@example.invalid',
    'maker',
  );
  await upsertBusinessUser(
    'e2e-growth-plan-user',
    'e2e-growth-plan-user@example.invalid',
    growthPlanBusiness.id,
    'E2E plan user',
  );

  const moderationBusiness = await upsertBusiness(
    'e2e-moderation-business',
    moderationHandle,
    'E2E moderation business',
    'e2e-moderation-business@example.invalid',
    'bakery',
  );
  await upsertBusinessUser(
    'e2e-moderation-user',
    'e2e-moderation-user@example.invalid',
    moderationBusiness.id,
    'E2E moderation user',
  );

  const spareBusiness = await upsertBusiness(
    'e2e-growth-spare',
    'e2e-growth-spare',
    'E2E growth spare',
    'e2e-growth-spare@example.invalid',
    'maker',
  );
  for (let index = 1; index <= 30; index += 1) {
    const suffix = String(index).padStart(2, '0');
    const item = await upsertItem(
      `e2e-paged-item-${suffix}`,
      spareBusiness.id,
      `e2e-paged-item-${suffix}`,
      `E2E paged offering ${suffix}`,
      'Pantry',
      100 + index,
    );
    await upsertWholesale(item.id, {
      moq: 1,
      unit: 'units',
      unitPrice: 100 + index,
      leadDays: 1,
      terms: `Fictional pagination fixture ${suffix}.`,
      published: true,
    });
  }

  const expiredPlanBusiness = await upsertBusiness(
    'e2e-growth-expired',
    'e2e-growth-expired',
    'E2E expired plan business',
    'e2e-growth-expired@example.invalid',
    'maker',
  );
  await upsertBusinessUser(
    'e2e-growth-expired-user',
    'e2e-growth-expired-user@example.invalid',
    expiredPlanBusiness.id,
    'E2E expired plan user',
  );
  for (let index = 1; index <= 4; index += 1) {
    const item = await upsertItem(
      `e2e-expired-item-${index}`,
      expiredPlanBusiness.id,
      `e2e-expired-item-${index}`,
      `E2E expired plan item ${index}`,
      'Pantry',
      100 * index,
    );
    await upsertWholesale(item.id, {
      moq: 1,
      unit: 'units',
      unitPrice: 90 * index,
      leadDays: index,
      terms: `Fictional expired-plan listing ${index}.`,
      published: index <= 3,
    });
  }

  const growthLoaf = await upsertItem('e2e-growth-loaf', growthBakery.id, 'e2e-growth-loaf', 'E2E growth loaf', 'Bakery', 500);
  await upsertItem('e2e-growth-cake', growthBakery.id, 'e2e-growth-cake', 'E2E growth cake', 'Bakery', 1500);
  await upsertWholesale(growthLoaf.id, {
    moq: 10,
    unit: 'loaves',
    unitPrice: 450,
    leadDays: 3,
    terms: 'Fictional wholesale terms for browser testing only.',
    published: true,
  });

  const unpricedLoaf = await upsertItem(
    'e2e-growth-unpriced',
    growthBakery.id,
    'e2e-growth-unpriced',
    'E2E unpriced loaf',
    'Bakery',
    600,
  );
  await upsertWholesale(unpricedLoaf.id, {
    moq: 2,
    unit: 'loaves',
    unitPrice: null,
    leadDays: 1,
    terms: 'Fictional unpriced wholesale terms; price is available on request.',
    published: true,
  });

  const blockedLoaf = await upsertItem(
    'e2e-growth-blocked',
    growthBakery.id,
    'e2e-growth-blocked',
    'E2E blocked loaf',
    'Bakery',
    550,
  );
  await upsertWholesale(blockedLoaf.id, {
    moq: 1,
    unit: 'loaves',
    unitPrice: 500,
    leadDays: 1,
    terms: 'Fictional restricted offering that must not accept requests.',
    published: true,
    blocked: true,
  });

  const catererPlatter = await upsertItem(
    'e2e-growth-platter',
    growthCaterer.id,
    'e2e-growth-platter',
    'E2E growth platter',
    'Prepared food',
    2500,
  );
  await upsertWholesale(catererPlatter.id, {
    moq: 5,
    unit: 'platters',
    unitPrice: 2200,
    leadDays: 2,
    terms: 'Fictional caterer wholesale terms.',
    published: true,
  });

  const catererTray = await upsertItem(
    'e2e-growth-caterer-tray',
    growthCaterer.id,
    'e2e-growth-caterer-tray',
    'E2E caterer tray',
    'Prepared food',
    1800,
  );
  await upsertWholesale(catererTray.id, {
    moq: 3,
    unit: 'trays',
    unitPrice: 1600,
    leadDays: 2,
    terms: 'Second fictional caterer offering, unpublished until a browser test publishes it.',
    published: false,
  });

  for (let index = 1; index <= 4; index += 1) {
    const item = await upsertItem(
      `e2e-limit-item-${index}`,
      growthLimit.id,
      `e2e-limit-item-${index}`,
      `E2E limit item ${index}`,
      'Pantry',
      100 * index,
    );
    await upsertWholesale(item.id, {
      moq: index,
      unit: 'units',
      unitPrice: 90 * index,
      leadDays: index,
      terms: `Fictional free-plan listing ${index}.`,
      published: index <= 3,
    });
  }

  const moderationLoaf = await upsertItem(
    'e2e-moderation-loaf',
    moderationBusiness.id,
    'e2e-moderation-loaf',
    'E2E moderation loaf',
    'Bakery',
    700,
  );
  await upsertWholesale(moderationLoaf.id, {
    moq: 4,
    unit: 'loaves',
    unitPrice: 650,
    leadDays: 1,
    terms: 'Fictional moderation fixture terms.',
    published: true,
  });

  await db.growthPlan.deleteMany({
    where: { supplierId: { in: [growthCaterer.id, growthLimit.id, growthPlanBusiness.id, moderationBusiness.id] } },
  });
  await db.growthPlan.upsert({
    where: { supplierId: growthBakery.id },
    update: { tier: 'growth', expiresAt: new Date(Date.now() + 30 * 86_400_000) },
    create: { supplierId: growthBakery.id, tier: 'growth', expiresAt: new Date(Date.now() + 30 * 86_400_000) },
  });
  await db.growthPlan.upsert({
    where: { supplierId: expiredPlanBusiness.id },
    update: { tier: 'growth', expiresAt: new Date(Date.now() - 86_400_000) },
    create: { supplierId: expiredPlanBusiness.id, tier: 'growth', expiresAt: new Date(Date.now() - 86_400_000) },
  });

  async function upsertProspect(id, name) {
    return db.discoveryProspect.upsert({
      where: { id },
      update: {
        name,
        reviewStatus: 'approved',
        permissionStatus: 'cleared',
        reviewedAt: new Date(),
        reviewNotes: 'Isolated fixture reviewed for browser tests.',
      },
      create: {
        id,
        name,
        category: 'Home kitchen',
        area: 'Test town',
        products: 'Fictional home kitchen offerings used only by browser tests.',
        sourceUrl: `https://example.org/${id}`,
        reviewStatus: 'approved',
        permissionStatus: 'cleared',
        reviewedAt: new Date(),
        reviewNotes: 'Isolated fixture reviewed for browser tests.',
      },
    });
  }

  const pendingClaimProspect = await upsertProspect('e2e-prospect-claim-pending', 'E2E pending claim prospect');
  const rejectedClaimProspect = await upsertProspect('e2e-prospect-claim-rejected', 'E2E rejected claim prospect');
  const verifiedClaimProspect = await upsertProspect('e2e-prospect-claim-verified', 'E2E verified claim prospect');
  await upsertProspect('e2e-prospect-claim-open', 'E2E open claim prospect');
  const adminClaimProspect = await upsertProspect('e2e-prospect-claim-admin', 'E2E admin review prospect');
  const rejectClaimProspect = await upsertProspect('e2e-prospect-claim-reject', 'E2E admin reject prospect');
  const duplicateClaimProspect = await upsertProspect('e2e-prospect-claim-duplicate', 'E2E duplicate claim prospect');
  const staleClaimProspect = await upsertProspect('e2e-prospect-claim-stale', 'E2E admin unconfirmed prospect');

  await db.discoveryProspect.upsert({
    where: { id: 'e2e-prospect-private' },
    update: {
      name: 'E2E private prospect',
      reviewStatus: 'pending',
      permissionStatus: 'not_assessed',
      reviewedAt: null,
      reviewNotes: 'Private fixture that must never be claimable or public.',
    },
    create: {
      id: 'e2e-prospect-private',
      name: 'E2E private prospect',
      category: 'Home kitchen',
      area: 'Test town',
      products: 'Fictional private prospect used only by browser tests.',
      sourceUrl: 'https://example.org/e2e-prospect-private',
      reviewStatus: 'pending',
      permissionStatus: 'not_assessed',
      reviewedAt: null,
      reviewNotes: 'Private fixture that must never be claimable or public.',
    },
  });

  await db.businessClaim.deleteMany({ where: { userId: { in: [customer.id, customerB.id, customerE.id, customerF.id] } } });
  await db.businessClaim.createMany({
    data: [
      {
        userId: customerB.id,
        prospectId: pendingClaimProspect.id,
        evidence: 'Fictional pending evidence for browser tests.',
        status: 'pending',
      },
      {
        userId: customerB.id,
        prospectId: rejectedClaimProspect.id,
        evidence: 'Fictional rejected evidence for browser tests.',
        status: 'rejected',
        reviewNotes: 'Fixture rejection; resubmit allowed.',
      },
      {
        userId: customerB.id,
        prospectId: verifiedClaimProspect.id,
        evidence: 'Fictional verified evidence for browser tests.',
        status: 'verified',
        reviewNotes: 'Fixture verified.',
      },
      {
        userId: customer.id,
        prospectId: adminClaimProspect.id,
        evidence: 'Fictional admin review evidence for browser tests.',
        status: 'pending',
      },
      {
        userId: customer.id,
        prospectId: rejectClaimProspect.id,
        evidence: 'Fictional admin reject evidence for browser tests.',
        status: 'pending',
      },
      {
        userId: customer.id,
        prospectId: duplicateClaimProspect.id,
        evidence: 'First fictional duplicate claim evidence.',
        status: 'pending',
      },
      {
        userId: customerE.id,
        prospectId: duplicateClaimProspect.id,
        evidence: 'Second fictional duplicate claim evidence.',
        status: 'pending',
      },
      {
        userId: customer.id,
        prospectId: staleClaimProspect.id,
        evidence: 'Fictional pending claim for admin confirmation and stale-version tests.',
        status: 'pending',
      },
    ],
  });

  await db.foodRequest.deleteMany({
    where: { userId: { in: [customer.id, customerB.id, customerC.id, customerD.id, customerF.id] } },
  });

  const now = Date.now();
  const neededBy = new Date(now + 7 * 86_400_000);
  const expiredNeededBy = new Date(now - 7 * 86_400_000);
  await db.foodRequest.createMany({
    data: Array.from({ length: 20 }, (_, index) => ({
      userId: customerC.id,
      supplierId: growthBakery.id,
      title: `E2E quota fixture ${String(index + 1).padStart(2, '0')}`,
      requirement: 'Fictional quota fixture used to verify the active request limit.',
      kind: 'custom',
      quantity: 1,
      budget: null,
      neededBy,
      status: 'open',
    })),
  });
  await db.foodRequest.createMany({
    data: Array.from({ length: 20 }, (_, index) => ({
      userId: customerD.id,
      supplierId: growthBakery.id,
      title: `E2E expired fixture ${String(index + 1).padStart(2, '0')}`,
      requirement: 'Fictional expired fixture; it must not consume the active request limit.',
      kind: 'custom',
      quantity: 1,
      budget: null,
      neededBy: expiredNeededBy,
      status: 'open',
    })),
  });
  await db.foodRequest.create({
    data: {
      userId: customerB.id,
      supplierId: growthBakery.id,
      title: 'E2E expired quoted fixture',
      requirement: 'Fictional expired quotation used to verify the select endpoint rejects it.',
      kind: 'custom',
      quantity: 2,
      budget: 5000,
      neededBy: expiredNeededBy,
      status: 'quoted',
      quoteAmount: 4800,
      quoteTerms: 'Fictional expired quotation terms.',
      quotedAt: new Date(now - 2 * 86_400_000),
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
