/* Fictional listings for scripts/listing-cards-browser.mjs. Never run against a real site or database.
 * Every category, plus the awkward cases: no town, no description, a very long name. */
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import assert from 'node:assert/strict';

const url = new URL(process.env.DATABASE_URL || 'postgresql://invalid');
assert.equal(url.hostname, 'localhost', 'Listing fixtures require local PostgreSQL');
assert.equal(url.pathname, '/freshpick_visual', 'Listing fixtures require a dedicated database');
assert.equal(process.env.FRESHPICK_VISUAL_FIXTURES, '1', 'Explicit fixture opt-in required');
const db = new PrismaClient();

const listing = (id, name, category, area, products, extra = {}) => ({
  id, name, category, area, products, sourceUrl: 'https://example.org/fixture',
  reviewStatus: 'approved', permissionStatus: 'cleared', reviewedAt: new Date(), ...extra,
});

async function main() {
  const rows = [
    listing('cards-cafe-one', 'Fixture Harbour Coffee', 'Café', 'Colombo 03', 'Espresso, pour-over and toasted sandwiches.', { whatsapp: '+94770000001', requestOptions: ['orders', 'bookings', 'questions'], website: 'https://example.org/harbour', instagram: 'https://www.instagram.com/example/' }),
    listing('cards-cafe-two', 'Fixture Lane Café', 'Café', 'Colombo 07', 'Filter coffee and short eats.'),
    listing('cards-bakery', 'Fixture Crumb Bakery', 'Bakery', 'Kandy', 'Sourdough, croissants and buns.', { facebook: 'https://www.facebook.com/example' }),
    listing('cards-cake', 'Fixture Celebration Cakes', 'Home bakery', 'Nugegoda', 'Custom cakes and cupcakes.'),
    listing('cards-restaurant', 'Fixture Lagoon Kitchen', 'Restaurant', 'Negombo', 'Rice and curry, seafood.'),
    listing('cards-grocery', 'Fixture Corner Grocer', 'Grocery', 'Colombo 05', 'Fresh produce and pantry staples.'),
    listing('cards-catering', 'Fixture Grazing Table', 'Grazing / catering', 'Dehiwala', 'Grazing boards and platters.'),
    listing('cards-juice', 'Fixture Juice Bar', 'Café', 'Colombo 04', 'Fresh fruit juices and smoothies.'),
    listing('cards-dessert', 'Fixture Gelato Room', 'Specialty food', 'Colombo 02', 'Small-batch gelato and sorbet.'),
    listing('cards-roaster', 'Fixture Coffee Roasters', 'Coffee', 'Kotte', 'Roasted coffee beans.'),
    listing('cards-tea', 'Fixture Tea Merchant', 'Tea', 'Nuwara Eliya', 'Loose-leaf Ceylon tea.'),
    listing('cards-pantry', 'Fixture Pantry Goods', 'Pantry goods', 'Galle', 'Sambols, spices and preserves.'),
    listing('cards-long-name', 'Fixture Very Long Business Name Bakery and Confectionery Company of the Western Province', 'Bakery', 'Sri Jayawardenepura Kotte', 'A deliberately long description that must be cut after two lines on a listing card, however wide the screen is, without pushing the action out of line with its neighbours in the grid.'),
    listing('cards-bare', 'Fixture Bare Listing', 'Specialty food', null, null),
    listing('osm-node-990001', 'Fixture Mapped Café', 'Café', 'Western Province', null, { labels: ['osm'] }),
    listing('overture-fixture-990002', 'Fixture Mapped Diner', 'Restaurant', 'Gampaha', null, { labels: ['overture'] }),
  ];
  // Enough listings for a second page of results.
  for (let n = 1; n <= 14; n++) rows.push(listing('cards-extra-' + n, `Fixture Neighbourhood Café ${n}`, 'Café', 'Kandy', 'Coffee and short eats.'));
  for (const data of rows) await db.discoveryProspect.upsert({ where: { id: data.id }, create: data, update: data });

  // A claimed page with no photographs, so the fallback is checked on an owner-managed profile too.
  const passwordHash = await bcrypt.hash('VisualFixtureOnly123!', 10);
  const owned = await db.supplier.upsert({
    where: { makerHandle: 'cards-claimed-cafe' },
    update: {},
    create: {
      name: 'Fixture Owner Café', contactName: 'Test owner', phone: '+94770000002', makerHandle: 'cards-claimed-cafe',
      makerPublished: true, applicationStatus: 'approved', status: 'active', businessType: 'cafe', offeringModel: 'products',
      makerTown: 'Colombo 06', makerBio: 'A fictional owner-managed café used only in browser tests.',
      makerWhatsApp: '+94770000002', businessWebsite: 'https://example.org/owner-cafe', requestOptions: ['orders', 'bookings', 'questions'],
    },
  });
  await db.user.upsert({
    where: { email: 'cards-owner@example.invalid' }, update: {},
    create: { firstName: 'Test', lastName: 'Owner', email: 'cards-owner@example.invalid', passwordHash, role: 'supplier', supplierId: owned.id, isEmailVerified: true },
  });
}

main().finally(() => db.$disconnect()).catch(error => { console.error(error); process.exitCode = 1; });
