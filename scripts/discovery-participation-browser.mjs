import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
// Run only with scripts/visual-review-seed.mjs and an isolated local production build.
const base = process.env.VISUAL_BASE_URL,
  out = process.env.VISUAL_OUTPUT_DIR || 'visual-review';
const database = new URL(process.env.DATABASE_URL || 'postgresql://invalid');
assert.equal(database.hostname, 'localhost');
assert.equal(database.pathname, '/freshpick_visual');
assert.equal(process.env.FRESHPICK_VISUAL_FIXTURES, '1');
assert.equal(process.env.VISUAL_LOGIN, 'visual-review@example.invalid');
assert(process.env.VISUAL_PASSWORD);

assert.match(base, /^http:\/\/(?:localhost|127\.0\.0\.1):\d+$/);
await fs.mkdir(out, { recursive: true });
const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH });
const button = (page, name) => page.getByRole('button', { name, exact: true });
async function open(context, route) {
  const p = await context.newPage();
  p.setDefaultTimeout(20000);
  p.on('pageerror', (e) => console.log('pageerror', e.message.slice(0, 140)));

  await p.goto(base + route, { waitUntil: 'domcontentloaded' });
  return p;
}
async function api(context, endpoint, body, expected = 200, method) {
  const response = await context.pages()[0].evaluate(
    async ({ endpoint, method, body }) => {
      const res = await fetch('/api/discovery/' + endpoint, {
        method: method || (body ? 'POST' : 'GET'),
        body: body ? JSON.stringify(body) : undefined,
        headers: { 'Content-Type': 'application/json' },
      });
      return { status: res.status, data: await res.json() };
    },
    { endpoint, method, body },
  );
  assert.equal(response.status, expected, endpoint + ' ' + response.status + ' ' + (response.data.error || ''));
  return response.data;
}
async function login(identifier = 'visual-customer@example.invalid') {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const login = await context.request.post(base + '/api/auth/login', {
    data: { identifier, password: process.env.VISUAL_PASSWORD },
    headers: { Origin: base },
  });
  assert(login.ok(), 'Login failed ' + login.status());
  await open(context, '/food-passport');
  return context;
}
async function sync(p) {
  await p.getByText('Sync across devices', { exact: true }).click();
  await button(p, 'Check account copy').click();
  await button(p, 'Sync stamps and notes').click();
  await p.getByText('Both copies are up to date.').waitFor();
}
try {
  const guest = await browser.newContext({ viewport: { width: 360, height: 840 } });
  const home = await open(guest, '/');
  await home.getByText(/Pick a dish ·/).click();
  await button(home, 'Something sweet').click();
  await home.getByRole('heading', { name: 'Watalappan' }).waitFor();
  await button(home, 'Next idea').click();
  await home.getByRole('heading', { name: 'Kalu dodol' }).waitFor();
  await home.getByLabel(/Language \//).selectOption('2');
  await home.getByRole('heading', { name: 'களு தொதல்' }).waitFor();
  await home
    .locator('details[open]')
    .first()
    .screenshot({ path: out + '/tamil.png' });
  assert(await home.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await home.getByLabel(/Language \//).selectOption('1');
  await button(home, 'උදේ කෑම').click();
  await home.getByRole('heading', { name: 'ආප්ප' }).waitFor();
  await home.getByRole('link', { name: 'වැඩි විස්තර' }).click();
  await button(home, 'Mark as tried').click();
  await button(home, '✓ Tried').waitFor();
  await home.goto(base + '/food-passport');
  await home.locator('#breakfast').getByText('1 / 5').waitFor();
  assert.equal(await home.locator('input[type=email]').count(), 0);
  await button(home, 'Remove').click();
  await home.getByRole('heading', { name: 'Add your first stamp' }).waitFor();
  await button(home, 'Mark as tried · Kottu').click();
  await home.getByLabel('Your private tasting note').fill('Extra chilli');
  await button(home, 'Save note').click();
  await home.getByText('Note saved on this device.').waitFor();
  await home.reload();
  await home.getByLabel('Your private tasting note').waitFor();
  assert.equal(await home.getByLabel('Your private tasting note').inputValue(), 'Extra chilli');
  await home.getByRole('link', { name: /Open trail map/ }).click();
  await home.getByRole('img', { name: /Street map of Colombo 7/ }).waitFor();
  console.log('Guest picker, languages, mobile layout and stamp passed');
  const directory = await open(guest, '/discover?q=visual');
  await directory.getByText(/Map of business results/).click();
  assert(
    (await directory.getByRole('link', { name: 'Get directions' }).first().getAttribute('href')).includes(
      '6.9,79.9',
    ),
  );
  assert.equal(await directory.locator('iframe[src*="openstreetmap"]').count(), 0);
  await directory.goto(base + '/makers/visual-review-bakery');
  await directory.getByText(/Listed prices/).waitFor();
  await directory.getByRole('link', { name: 'Suggest a food tip or correction' }).click();
  await directory.waitForFunction(() =>
    document.querySelector('textarea')?.value.includes('/makers/visual-review-bakery'),
  );
  console.log('Directory, map consent, price and editorial contribution prefill passed');
  const one = await login();
  const other = await login(process.env.VISUAL_LOGIN);
  // Give the second browser the same session with a fresh, independent local Passport.
  const two = await browser.newContext({
    viewport: { width: 390, height: 844 },
    storageState: { cookies: await one.cookies(), origins: [] },
  });
  await open(two, '/food-passport');
  const { accountId, copy: previous } = await api(one, 'passport');
  assert(!previous, 'expected empty account');
  const first = await open(one, '/food-atlas/kottu');
  await button(first, 'Mark as tried').click();
  await button(first, '✓ Tried').waitFor();
  await first.goto(base + '/food-passport');
  await first.getByLabel('Your private tasting note').fill('Test note');
  await button(first, 'Save note').click();
  await sync(first);
  const { copy } = await api(one, 'passport');
  assert.equal(copy.entries[0].note, 'Test note');
  assert.equal((await api(other, 'passport')).copy, null);
  await api(other, 'passport', { action: 'save', version: null, entries: copy.entries, accountId }, 409);
  const second = await open(two, '/food-passport');
  await sync(second);
  await second.getByLabel('Your private tasting note').waitFor();
  assert.equal(await second.getByLabel('Your private tasting note').inputValue(), 'Test note');
  await api(one, 'passport', { action: 'save', version: copy.version, entries: [], accountId }, 409);
  await second.screenshot({ path: out + '/passport.png', fullPage: true });
  second.on('dialog', (dialog) => dialog.accept());
  first.on('dialog', (dialog) => dialog.accept());
  await button(second, 'Remove').click();
  await second.getByLabel('How to sync').selectOption('device');
  await button(second, 'Sync stamps and notes').click();
  await second.getByText('Both copies are up to date.').waitFor();
  assert.equal((await api(two, 'passport')).copy.entries.length, 0);
  await button(first, 'Check account copy').click();
  await first.getByText(/0 on your account/).waitFor();
  await first.getByLabel('How to sync').selectOption('account');
  await button(first, 'Sync stamps and notes').click();
  await first.getByText('Both copies are up to date.').waitFor();
  assert.equal(await first.getByLabel('Your private tasting note').count(), 0);
  await button(second, 'Check account copy').click();
  await button(second, 'Delete account copy').click();
  await second.getByText('Account copy deleted.').waitFor();
  assert.equal((await api(one, 'passport')).copy, null);
  console.log('Two devices, separate accounts, notes, stale versions, deletion passed');
  const hrefs = [
    '/food-atlas/kottu',
    '/food-atlas/hoppers',
    '/makers/visual-review-bakery/items/visual-review-hidden',
  ];
  for (const href of hrefs)
    await api(
      one,
      'saved',
      { action: 'save', accountId, pick: { title: 'Fixture', kind: 'dish', href } },
      200,
      'PUT',
    );
  const title = 'Fixture vote ' + Date.now();
  await api(one, 'collections', { accountId, title, hrefs, action: 'create' });
  const getCollection = async () => (await api(one, 'collections')).collections.find((c) => c.title === title);
  const start = await getCollection();
  await api(one, 'collections', {
    accountId,
    id: start.id,
    version: start.updatedAt,
    action: 'share',
    enabled: true,
  });
  const shared = await getCollection(),
    token = shared.shareToken;
  const publicVote = await open(guest, '/collections/' + token);
  await publicVote.getByText('Sign in to vote').waitFor();
  assert(!(await publicVote.locator('body').innerText()).includes('hidden'));
  const poll = await open(other, '/collections/' + token);
  await button(poll, 'Vote for Kottu').click();
  await button(poll, 'Withdraw vote for Kottu').waitFor();
  await api(one, 'votes', { token, accountId, href: hrefs[2] }, 404);
  assert.equal((await api(one, 'votes', { token, accountId, href: hrefs[0] })).totals[hrefs[0]], 2);
  await button(poll, 'Vote for Hoppers (appa)').click();
  await button(poll, 'Withdraw vote for Hoppers (appa)').waitFor();
  assert.equal((await api(one, 'votes', { token, accountId })).totals[hrefs[0]], 1);
  await button(poll, 'Withdraw vote for Hoppers (appa)').click();
  await poll.getByText('Vote removed.').waitFor();
  await api(one, 'collections', {
    accountId,
    id: shared.id,
    version: shared.updatedAt,
    action: 'share',
    enabled: false,
  });
  await api(one, 'votes', { accountId, token, href: hrefs[0] }, 404);
  const revoked = await getCollection();
  await api(one, 'collections', { accountId, id: revoked.id, version: revoked.updatedAt, action: 'delete' });
  for (const href of hrefs) await api(one, 'saved', { action: 'remove', accountId, href }, 200, 'PUT');
  console.log('Shared collection, public view, hidden pick, vote changes, withdrawal and revocation passed');
  const following = await open(one, '/following');
  await button(following, 'Check for new alerts').click();
  await following.getByText(/No new alerts|new alerts in Notifications/).waitFor();
  console.log('Opt-in alerts refresh passed');
} finally {
  await browser.close();
}
