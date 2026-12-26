/* Browser checks for listing cards, profiles and the claim flow, on an isolated local site.
 * Needs scripts/listing-cards-seed.mjs. WhatsApp is intercepted; no message is ever sent. */
import { chromium } from 'playwright';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';

const base = process.env.VISUAL_BASE_URL || 'http://localhost:3000';
assert(['localhost', '127.0.0.1'].includes(new URL(base).hostname), 'These checks only run against a local site');
const out = process.env.VISUAL_OUTPUT_DIR || 'visual-review';
const widths = [320, 375, 390, 430, 768, 1024, 1440, 1920];
const routes = [
  ['home', '/'], ['discover', '/discover'], ['coffee', '/explore/coffee-cafes'], ['bakeries', '/explore/bakeries'],
  ['dining', '/eat-drink'], ['makers', '/makers'], ['empty', '/discover?q=cards-no-match-000'],
  ['unclaimed', '/places/cards-cafe-one'], ['unclaimed-bare', '/places/cards-bare'], ['long-name', '/places/cards-long-name'],
  ['claimed', '/makers/visual-review-bakery'], ['claimed-no-photo', '/makers/cards-claimed-cafe'],
  ['claim', '/claim/listing/cards-cafe-one'], ['saved', '/saved'], ['location', '/locations/colombo'],
];
const shots = new Set([390, 1440]);
await fs.mkdir(out, { recursive: true });
const failures = [];
const check = async (name, run) => {
  try { await run(); console.log('ok   ' + name); } catch (error) { failures.push(name + ': ' + error.message.split('\n')[0]); console.log('FAIL ' + name + ': ' + error.message.split('\n')[0]); }
};
const browser = await chromium.launch();

async function open(width) {
  const context = await browser.newContext({ baseURL: base, viewport: { width, height: width < 768 ? 844 : 900 }, reducedMotion: 'reduce', ...(width < 768 ? { isMobile: true, hasTouch: true } : {}) });
  const outside = [];
  await context.route(url => url.origin !== new URL(base).origin && /^https?:/.test(url.protocol), route => { outside.push(route.request().url()); return route.abort(); });
  context.setDefaultTimeout(15000);
  return { context, page: await context.newPage(), outside };
}
async function visit(page, path) {
  const response = await page.goto(path, { waitUntil: 'load' });
  assert.equal(response.status(), 200, path);
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.race([Promise.all([...document.images].map(image => { image.loading = 'eager'; return image.decode().catch(() => {}); })), new Promise(done => setTimeout(done, 8000))]);
  });
}

/** Overflow, broken images, clipped or undersized controls on the redesigned parts. */
const measure = page => page.evaluate(() => {
  const width = document.documentElement.clientWidth;
  const visible = el => { const r = el.getBoundingClientRect(); return r.width > 1 && r.height > 1 && getComputedStyle(el).visibility !== 'hidden'; };
  const scrolls = el => el.closest('.fpl-rail, .fpl-chips, .fp-department-nav');
  const targets = [...document.querySelectorAll('.fpl-save, .fpl-chips a, .fp-department-nav a, .fpl-viewtoggle button, .fpl-pagination a, .fpl-button, .fpl-claim-secondary, .fpl-contact-list a, .fpl-actions button, .fpl-actions a, .fpl-crumbs a, .fp-finder-toggle')].filter(visible);
  return {
    overflow: document.documentElement.scrollWidth - width,
    broken: [...document.querySelectorAll('main img')].filter(i => i.complete && !i.naturalWidth).map(i => i.currentSrc),
    small: targets.filter(el => { const r = el.getBoundingClientRect(); return r.height < 39.5 || r.width < 39.5; }).map(el => el.className + ' ' + el.textContent.trim().slice(0, 30) + ' ' + Math.round(el.getBoundingClientRect().width) + 'x' + Math.round(el.getBoundingClientRect().height)),
    clipped: targets.filter(el => !scrolls(el)).filter(el => { const r = el.getBoundingClientRect(); return r.left < -1 || r.right > width + 1; }).map(el => el.textContent.trim().slice(0, 30)),
    cards: [...document.querySelectorAll('.fpl-grid .fpl-card')].filter(visible).map(el => Math.round(el.getBoundingClientRect().width)),
  };
});

for (const width of widths) {
  const { context, page } = await open(width);
  await context.addInitScript(() => localStorage.setItem('freshpick:saved-maker-picks', JSON.stringify([
    { href: '/places/cards-cafe-one', title: 'Fixture Harbour Coffee', kind: 'Business' }, { href: '/makers/visual-review-bakery', title: 'Visual review fixture — bakery', kind: 'Bakery' }, { href: '/food-atlas/kottu', title: 'Kottu', kind: 'Dish' }])));
  for (const [name, path] of routes) await check(`${name} @${width}`, async () => {
    await visit(page, path);
    if (name === 'saved') await page.locator('.fpl-saved .fpl-card').first().waitFor();
    const found = await measure(page);
    assert(found.overflow <= 1, 'horizontal overflow ' + found.overflow);
    assert.deepEqual(found.broken, [], 'broken images');
    assert.deepEqual(found.small, [], 'small touch targets');
    assert.deepEqual(found.clipped, [], 'clipped controls');
    assert(found.cards.every(w => w >= 240), 'card narrower than 240px: ' + Math.min(...found.cards));
    if (shots.has(width)) {
      await page.screenshot({ path: `${out}/listing-${name}-${width}.png`, fullPage: true, animations: 'disabled' });
      await page.screenshot({ path: `${out}/listing-${name}-${width}-fold.png`, animations: 'disabled' });
    }
  });
  await context.close();
}

await check('card: whole card opens the page, save is separate, list view persists', async () => {
  const { context, page } = await open(1440);
  await visit(page, '/discover?q=Fixture+Harbour');
  const card = page.locator('.fpl-card', { hasText: 'Fixture Harbour Coffee' });
  await card.locator('.fpl-save').click();
  assert.equal(await card.locator('.fpl-save').getAttribute('aria-pressed'), 'true');
  assert.equal(new URL(page.url()).pathname, '/discover', 'saving must not navigate');
  await page.getByRole('button', { name: 'List', exact: true }).click();
  await page.reload();
  await page.locator('.fpl-results[data-view="list"]').waitFor();
  await page.getByRole('button', { name: 'Grid', exact: true }).click();
  // The name's link covers the image, so click the point as a visitor would.
  const image = await card.locator('.fpl-card-media').boundingBox();
  await page.mouse.click(image.x + 100, image.y + 100);
  await page.waitForURL(url => url.pathname === '/places/cards-cafe-one');
  await context.close();
});

await check('discovery: counts, quick filters and pagination cover both kinds', async () => {
  const { context, page } = await open(1440);
  await visit(page, '/discover');
  const total = Number((await page.locator('.fp26-resultbar p').innerText()).match(/\d+/)[0]);
  const shown = await page.locator('#makers-results .fpl-card').count();
  assert(total > shown && shown === 24, `count ${total}, shown ${shown}`);
  assert(await page.locator('#makers-results .fpl-card[data-claimed="true"]').count() > 0);
  assert(await page.locator('#makers-results .fpl-card[data-claimed="false"]').count() > 0);
  await page.getByRole('navigation', { name: 'Result pages' }).getByRole('link', { name: 'Next' }).click();
  await page.waitForURL(url => url.searchParams.get('page') === '2');
  await page.getByRole('navigation', { name: 'Quick filters' }).getByRole('link', { name: 'Owner-managed' }).click();
  await page.waitForURL(url => url.searchParams.get('with') === 'owner' && !url.searchParams.get('page'));
  assert.equal(await page.locator('#makers-results .fpl-card[data-claimed="false"]').count(), 0);
  assert.match(await page.locator('meta[name="robots"]').getAttribute('content'), /noindex/);
  await visit(page, '/explore/bakeries?with=owner');
  assert.match(await page.locator('meta[name="robots"]').getAttribute('content'), /noindex/, 'filtered department page');
  await context.close();
});

await check('phone filters open as a dismissible bottom sheet', async () => {
  const { context, page } = await open(390);
  await visit(page, '/discover');
  const toggle = page.locator('.fp-finder-toggle');
  await toggle.click();
  const sheet = page.getByRole('dialog', { name: 'Filters and sorting' });
  await sheet.waitFor();
  const box = await sheet.boundingBox();
  assert(Math.abs(box.y + box.height - 844) <= 2, 'sheet must sit at the bottom');
  const backdrop = await page.locator('.fpl-sheet-backdrop').boundingBox();
  assert(backdrop.y === 0 && backdrop.height >= 840 && backdrop.width >= 388, 'backdrop must cover the page');
  await page.screenshot({ path: `${out}/listing-filter-sheet-390.png` });
  await page.keyboard.press('Escape');
  await sheet.waitFor({ state: 'hidden' });
  await toggle.click();
  await page.locator('select[name="sort"]').selectOption('newest');
  await sheet.getByRole('button', { name: 'Show results' }).click();
  await page.waitForURL(url => url.searchParams.get('sort') === 'newest');
  await context.close();
});

await check('unclaimed profile: claim, removal and correction links; no invented actions', async () => {
  const { context, page } = await open(1440);
  await visit(page, '/places/cards-cafe-one');
  const claim = page.locator('.fpl-claim');
  assert.equal(await claim.getByRole('link', { name: 'Claim this business' }).getAttribute('href'), '/claim/listing/cards-cafe-one');
  assert.equal(await claim.getByRole('link', { name: 'Request removal' }).getAttribute('href'), '/claim/listing/cards-cafe-one?action=remove');
  assert.match(await claim.getByRole('link', { name: 'Suggest a correction' }).getAttribute('href'), /^\/contact\?type=suggest/);
  assert(!(await page.content()).includes('94770000001'), 'the WhatsApp number must not be in the page');
  await visit(page, '/places/cards-bare');
  assert.equal(await page.locator('.fpl-actions .fp-requests').count(), 0);
  assert.equal(await page.locator('.fpl-contact-list').count(), 0);
  assert(await page.getByText('No verified contact link is available yet.').isVisible());
  await visit(page, '/claim/listing/cards-cafe-one?action=remove');
  await page.getByRole('heading', { name: 'Don’t list us' }).waitFor();
  await context.close();
});

await check('private claim links: keep working, replaced ones stop, never public', async () => {
  const { PrismaClient } = await import('@prisma/client');
  const db = new PrismaClient();
  const token = id => id + createHmac('sha256', process.env.JWT_SECRET).update('claim-link:' + id).digest('hex').slice(0, 24);
  const first = 'aaaabbbbccccdddd', second = '1111222233334444';
  const { context, page } = await open(390);
  try {
    // An expiry date in the past must not matter: links do not expire.
    await db.discoveryProspect.update({ where: { id: 'cards-cafe-two' }, data: { claimLinkId: first, claimLinkExpiresAt: new Date('2020-01-01') } });
    await visit(page, '/claim/' + token(first));
    assert(await page.getByRole('button', { name: 'Claim my page' }).isVisible());
    await page.screenshot({ path: `${out}/listing-claim-link-390.png`, fullPage: true });
    assert(!(await (await context.request.get('/places/cards-cafe-two')).text()).includes(token(first)), 'token on a public page');
    await db.discoveryProspect.update({ where: { id: 'cards-cafe-two' }, data: { claimLinkId: second } });
    await visit(page, '/claim/' + token(first));
    await page.getByRole('heading', { name: 'This link is not valid' }).waitFor();
    await visit(page, '/claim/' + token(second));
    assert(await page.getByRole('button', { name: 'Claim my page' }).isVisible());
    const after = await db.discoveryProspect.findUnique({ where: { id: 'cards-cafe-two' } });
    assert.equal(after.canonicalSupplierId, null, 'viewing a link must not claim');
    assert.equal(after.ownerResponse, null);
  } finally { await db.$disconnect(); await context.close(); }
});

await check('WhatsApp question from a listing is saved and never sent by the test', async () => {
  const { context, page, outside } = await open(390);
  await visit(page, '/places/cards-cafe-one');
  await page.locator('.fpl-profile-hero').getByRole('button', { name: 'Ask a question' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.locator('textarea').first().fill('Browser check: are you open on Sunday?');
  const sent = page.waitForResponse(response => response.url().endsWith('/api/requests') && response.request().method() === 'POST');
  await dialog.locator('form button[type="submit"]').click();
  const response = await sent;
  assert(response.ok(), 'request API ' + response.status());
  await page.waitForTimeout(800);
  const links = await page.locator('a[href^="https://wa.me/"]').count();
  assert(links > 0 || outside.some(url => url.startsWith('https://wa.me/94770000001')), 'no WhatsApp hand-off');
  await context.close();
});

await browser.close();
console.log(failures.length ? `\n${failures.length} failed` : '\nAll listing checks passed');
if (failures.length) process.exitCode = 1;
