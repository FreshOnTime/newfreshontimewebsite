/* Isolated fixtures for scripts/marketplace-journeys-browser.mjs. Never run against a real site or database. */
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import assert from 'node:assert/strict';
const url = new URL(process.env.DATABASE_URL || 'postgresql://invalid');
assert.equal(url.hostname, 'localhost', 'Journey fixtures require local PostgreSQL');
assert.equal(url.pathname, '/freshpick_visual', 'Journey fixtures require a dedicated database');
assert.equal(process.env.FRESHPICK_VISUAL_FIXTURES, '1', 'Explicit fixture opt-in required');
const db = new PrismaClient();
const passwordHash = await bcrypt.hash('VisualFixtureOnly123!', 10);
async function business(key, name, data) {
  const supplier = await db.supplier.create({ data: {
    name, contactName: 'Test owner', phone: '+12025550' + data.line, makerHandle: key, makerPublished: true,
    makerBio: 'A fictional business used only in isolated browser tests.', makerTown: 'Test town',
    makerWhatsApp: '+12025550' + data.line, makerFulfilment: 'Direct enquiry', applicationStatus: 'approved', status: 'active',
    businessType: data.businessType, offeringModel: data.offeringModel, businessOfferingLabels: data.labels,
  } });
  await db.user.create({ data: { firstName: 'Test', lastName: 'Owner', email: key + '@example.invalid', passwordHash, role: 'supplier', supplierId: supplier.id, isEmailVerified: true } });
  return supplier;
}
try {
  await business('journey-caterer', 'Journey fixture caterer', { line: '111', businessType: 'caterer', offeringModel: 'services', labels: ['Wedding catering', 'Corporate lunches'] });
  const shop = await business('journey-bakery', 'Journey fixture bakery', { line: '112', businessType: 'bakery', offeringModel: 'products', labels: [] });
  await db.makerItem.create({ data: { supplierId: shop.id, slug: 'journey-tea-cake', name: 'Journey tea & lime cake', description: 'Fictional listing.', kind: 'Bakery', price: 1490.5, madeToOrder: true, published: true } });
  await db.makerItem.create({ data: { supplierId: shop.id, slug: 'journey-unpriced', name: 'Journey unpriced box', description: 'Fictional listing without a price.', kind: 'Bakery', published: true } });
  await db.user.create({ data: { firstName: 'New', lastName: 'Applicant', email: 'journey-applicant@example.invalid', passwordHash, role: 'customer', isEmailVerified: true } });
  await db.user.create({ data: { firstName: 'Journey', lastName: 'Admin', email: 'journey-admin@example.invalid', passwordHash, role: 'admin', isEmailVerified: true } });
} finally { await db.$disconnect(); }
