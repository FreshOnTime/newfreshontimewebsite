/* End-to-end marketplace journeys against an isolated local site. WhatsApp is intercepted; no message is ever sent. */
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const base = process.env.VISUAL_BASE_URL || 'http://localhost:3000';
assert(['localhost', '127.0.0.1'].includes(new URL(base).hostname), 'Journeys only run against a local site');
const password = process.env.VISUAL_PASSWORD || 'VisualFixtureOnly123!';
const only = process.env.JOURNEY;
const bakery = '/makers/journey-bakery', caterer = '/makers/journey-caterer', cake = bakery + '/items/journey-tea-cake';
const applicant = 'Journey applicant kitchen';
const phone = { width: 390, height: 844 }, desktop = { width: 1440, height: 900 };

const browser = await chromium.launch();
async function open(viewport = desktop, email) {
  const context = await browser.newContext({ baseURL: base, viewport, reducedMotion: 'reduce' });
  // Nothing may leave the test machine.
  const outside = [];
  await context.route(url => url.origin !== new URL(base).origin && /^https?:/.test(url.protocol), route => { outside.push(route.request().url()); return route.abort(); });
  context.setDefaultTimeout(12000);
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  if (email) {
    const response = await context.request.post('/api/auth/login', { data: { identifier: email, email, password }, headers: { origin: new URL(base).origin } });
    assert.equal(response.status(), 200, 'Fixture sign-in failed for ' + email);
  }
  return { page, context, errors, outside };
}
const visit = async (page, path, status = 200) => {
  const response = await page.goto(path, { waitUntil: 'domcontentloaded' });
  assert.equal(response.status(), status, path);
  await page.locator('main').first().waitFor();
};
const enquiry = async link => new URL(await link.getAttribute('href'));
/** Calls the API from the page itself, with the visitor's own session cookies. Returns { status, body }. */
async function api(page, path, data, method = data ? 'POST' : 'GET') {
  if (page.url() === 'about:blank') await page.goto('/about', { waitUntil: 'domcontentloaded' });
  return page.evaluate(async ([url, body, verb]) => {
    const response = await fetch(url, { method: verb, headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined });
    return { status: response.status, body: await response.json().catch(() => null) };
  }, [path, data, method]);
}
/** Retries until a condition holds, for values that change after hydration. */
async function until(check, message) {
  let last;
  for (let i = 0; i < 60; i++) { try { if (await check()) return; } catch (error) { last = error; } await new Promise(done => setTimeout(done, 200)); }
  throw new Error(message + (last ? ': ' + last.message : ''));
}

const journeys = {
  async 'home page loads for an anonymous visitor without errors'() {
    const { page, context, errors } = await open(); const failed = [];
    page.on('response', r => { if (r.url().startsWith(base) && r.status() >= 400) failed.push(r.status() + ' ' + r.url()); });
    await visit(page, '/');
    assert.equal(await page.locator('main h1').count(), 1);
    await page.waitForResponse(r => r.url().includes('/api/auth/me'));
    assert.deepEqual(failed, []); assert.deepEqual(errors, []);
    await context.close();
  },
  async 'visitor searches for a product from the home page'() {
    const { page, context } = await open(phone); await visit(page, '/');
    const form = page.locator('main form[role="search"]').first();
    await form.locator('input[name="q"]').fill('tea & lime');
    await Promise.all([page.waitForURL(/\/discover\?/), form.locator('button[type="submit"]').click()]);
    assert.equal(new URL(page.url()).searchParams.get('q'), 'tea & lime');
    await page.locator(`main a[href="${cake}"]`).first().waitFor();
    await context.close();
  },
  async 'category filter is kept in the address and restored by Back'() {
    const { page, context } = await open(); await visit(page, '/discover?q=journey');
    const select = page.locator('main form select[name="type"], main form select[name="specialty"]').first();
    const name = await select.getAttribute('name'), value = name === 'type' ? 'caterer' : 'event-catering';
    await page.locator('main .fp-finder-toggle').click();
    await select.selectOption(value);
    await Promise.all([page.waitForURL(url => url.searchParams.get(name) === value), page.locator('main form button[type="submit"]').first().click()]);
    await page.goBack({ waitUntil: 'domcontentloaded' });
    await until(() => !new URL(page.url()).searchParams.get(name), 'Back must remove the filter');
    assert.equal(new URL(page.url()).searchParams.get('q'), 'journey');
    await page.goForward({ waitUntil: 'domcontentloaded' });
    await until(() => new URL(page.url()).searchParams.get(name) === value, 'Forward must restore the filter');
    await context.close();
  },
  async 'visitor opens a business, then a product, then goes back'() {
    const { page, context } = await open(phone); await visit(page, bakery);
    await page.getByRole('heading', { level: 1, name: 'Journey fixture bakery' }).waitFor();
    await Promise.all([page.waitForURL(url => url.pathname === cake), page.locator(`#maker-items a[href="${cake}"]`).first().click()]);
    await page.getByRole('heading', { level: 1, name: 'Journey tea & lime cake' }).waitFor();
    await page.goBack(); await page.waitForURL(url => url.pathname === bakery);
    await page.getByRole('heading', { level: 1, name: 'Journey fixture bakery' }).waitFor();
    await context.close();
  },
  async 'quantity changes the total and the WhatsApp enquiry'() {
    const { page, context, outside } = await open(phone); await visit(page, cake);
    const panel = page.locator('.fp-enquiry'), link = panel.getByRole('link', { name: /WhatsApp/ });
    const first = await enquiry(link);
    assert.equal(first.origin + first.pathname, 'https://wa.me/12025550112');
    assert.match(first.searchParams.get('text'), /Quantity: 1\nEstimated Total: LKR 1,490\.50\n/);
    await until(async () => { await panel.getByRole('button', { name: 'Increase quantity' }).click(); return Number(await panel.getByLabel('Quantity', { exact: true }).inputValue()) >= 2; }, 'Quantity must increase');
    await panel.getByLabel('Quantity', { exact: true }).fill('3');
    await until(async () => (await panel.innerText()).includes('LKR 4,471.50'), 'Total must follow quantity');
    assert.equal((await enquiry(link)).searchParams.get('text'), [
      'Hi, I found your business on Freshpick and would like to enquire about the following product.', '',
      'Product: Journey tea & lime cake', 'Quantity: 3', 'Estimated Total: LKR 4,471.50',
      'Product Link: ' + (await page.locator('link[rel=canonical]').getAttribute('href')), '',
      'Could you please confirm availability and delivery options?', '', 'Thank you.'].join('\n'));
    await panel.getByLabel('Quantity', { exact: true }).fill('');
    await panel.getByLabel('Quantity', { exact: true }).blur();
    assert.equal(await panel.getByLabel('Quantity', { exact: true }).inputValue(), '1');
    assert(await panel.getByRole('button', { name: 'Decrease quantity' }).isDisabled());
    assert.deepEqual(outside.filter(url => /wa\.me|whatsapp/.test(url)), []);
    await context.close();
  },
  async 'a product without a price shows no total and no invented option'() {
    const { page, context } = await open(); await visit(page, bakery + '/items/journey-unpriced');
    const text = (await enquiry(page.locator('.fp-enquiry').getByRole('link', { name: /WhatsApp/ }))).searchParams.get('text');
    assert.doesNotMatch(text, /Total|Option|undefined|null|NaN/);
    assert(await page.getByText('The business will confirm the price.').isVisible());
    await context.close();
  },
  async 'a menu order combines products into one enquiry'() {
    const { page, context } = await open(phone); await visit(page, bakery + '/menu');
    const add = page.getByRole('button', { name: /tea & lime cake/i }).filter({ hasNotText: /remove|decrease/i }).last();
    await until(async () => { await add.click(); return await page.locator('a[href^="https://wa.me/"]').count(); }, 'Order link must appear');
    const text = (await enquiry(page.locator('a[href^="https://wa.me/"]').last())).searchParams.get('text');
    assert.match(text, /Journey tea & lime cake/); assert.match(text, /Estimated Total: LKR/); assert.match(text, /\/makers\/journey-bakery\/menu/);
    await context.close();
  },
  async 'a service-only business page shows services and no products'() {
    const { page, context } = await open(phone); await visit(page, caterer);
    await page.getByRole('heading', { name: 'Services', exact: true }).waitFor();
    for (const service of ['Wedding catering', 'Corporate lunches']) assert(await page.locator('#business-services').getByText(service).isVisible());
    assert.equal(await page.locator('#maker-items').count(), 0);
    assert.doesNotMatch(await page.locator('main').innerText(), /0 items|offerings published|browse products/i);
    const link = await enquiry(page.locator('main a[href^="https://wa.me/"]').first());
    assert.doesNotMatch(link.searchParams.get('text'), /Product|Quantity/);
    await page.goto(caterer + '/menu'); assert.equal(new URL(page.url()).pathname, caterer);
    await context.close();
  },
  async 'a service-only owner cannot create products in the studio or the API'() {
    const { page, context } = await open(desktop, 'journey-caterer@example.invalid'); await visit(page, '/dashboard');
    await page.getByRole('button', { name: /Business (profile|page)|Profile/ }).first().waitFor();
    assert.equal(await page.getByRole('button', { name: /Add product|Add menu item/ }).count(), 0);
    assert.equal(await page.getByRole('button', { name: /^(Products|Menu items|Batches)/ }).count(), 0);
    const item = { action: 'item', name: 'Not allowed', description: 'Should be refused', kind: 'Bakery', price: 10, image: null, madeToOrder: true, published: true };
    for (const body of [item, { action: 'importDrafts', rows: [{ name: 'Not allowed', description: 'Should be refused', kind: 'Bakery', price: 10 }] }]) {
      const response = await api(page, '/api/suppliers/maker', body);
      assert.equal(response.status, 403); assert.match(response.body.error, /services only/i);
    }
    await context.close();
  },
  async 'a product owner signs in, updates the business and manages a product'() {
    const { page, context } = await open(desktop); await visit(page, '/auth/login?redirect=%2Fdashboard');
    await page.locator('main input[type="password"]').waitFor();
    await until(async () => {
      if (new URL(page.url()).pathname === '/dashboard') return true;
      await page.locator('main form input:not([type=password]):not([type=checkbox]):not([type=hidden])').first().fill('journey-bakery@example.invalid');
      await page.locator('main input[type="password"]').fill(password);
      await page.locator('main form button[type="submit"]').first().click();
      await page.waitForURL(url => url.pathname === '/dashboard', { timeout: 5000 }); return true;
    }, 'Owner must reach the dashboard after signing in');
    await page.getByRole('button', { name: /^Profile/ }).first().click();
    await page.locator('textarea[name="bio"]').fill('Updated by the browser journey.');
    const saved = page.waitForResponse(r => r.url().endsWith('/api/suppliers/maker') && r.request().method() === 'POST');
    await page.locator('form:has(textarea[name="bio"]) button:not([type="button"])').last().click();
    assert.equal((await saved).status(), 200);
    await page.getByRole('button', { name: /^Overview/ }).first().click();
    await page.getByRole('button', { name: /Add product/ }).first().click();
    const form = page.locator('form:has(input[name="name"]):has(select[name="kind"])');
    await form.locator('input[name="name"]').fill('Journey new loaf'); await form.locator('textarea[name="description"]').fill('Created by a browser journey.');
    await form.locator('input[name="price"]').fill('725'); await form.locator('input[name="published"]').check();
    const created = page.waitForResponse(r => r.url().endsWith('/api/suppliers/maker') && r.request().method() === 'POST');
    await form.getByRole('button', { name: 'Save item' }).click(); assert.equal((await created).status(), 200);
    await page.getByRole('button', { name: 'Edit Journey new loaf' }).click();
    await form.locator('input[name="price"]').fill('750');
    const edited = page.waitForResponse(r => r.url().endsWith('/api/suppliers/maker') && r.request().method() === 'POST');
    await form.getByRole('button', { name: 'Save item' }).click(); assert.equal((await edited).status(), 200);
    await visit(page, bakery);
    assert(await page.getByText('Updated by the browser journey.').first().isVisible());
    assert.match(await page.locator('#maker-items').innerText(), /Journey new loaf[\s\S]*750/);
    await context.close();
  },
  async 'signing in twice at the same moment works both times'() {
    const { page, context } = await open(); await visit(page, '/about');
    const data = { identifier: 'journey-caterer@example.invalid', password };
    const results = await Promise.all([1, 2, 3].map(() => api(page, '/api/auth/login', data)));
    assert.deepEqual(results.map(r => r.status), [200, 200, 200]);
    assert.equal((await api(page, '/api/auth/login', { ...data, password: 'wrong-password-1' })).status, 401);
    await context.close();
  },
  async 'an owner cannot edit another business\'s product'() {
    const owner = await open(desktop, 'journey-bakery@example.invalid');
    const other = await open(desktop, process.env.VISUAL_LOGIN || 'visual-review@example.invalid');
    const target = (await api(owner.page, '/api/suppliers/maker')).body.items[0];
    const response = await api(other.page, '/api/suppliers/maker', { action: 'item', id: target.id, name: 'Taken over', description: 'Should be refused', kind: 'Bakery', price: 1, image: null, madeToOrder: true, published: true });
    assert.equal(response.status, 404);
    assert.equal((await api(owner.page, '/api/suppliers/maker')).body.items.find(i => i.id === target.id).name, target.name);
    await owner.context.close(); await other.context.close();
  },
  async 'a new owner registers a service-only business'() {
    const { page, context } = await open(phone, 'journey-applicant@example.invalid'); await visit(page, '/dashboard/business-onboarding');
    await page.getByRole('button', { name: /^Caterer|Catering/ }).first().click();
    await page.getByRole('radio', { name: /Services only/ }).check();
    await page.getByRole('button', { name: /Continue/ }).last().click();
    await page.locator('input[name="name"]').fill(applicant); await page.locator('input[name="town"]').fill('Kandy'); await page.locator('input[name="phone"]').fill('0772345678');
    await page.getByRole('button', { name: 'Review application' }).click();
    await page.getByText(/Services only · Kandy/).waitFor();
    const sent = page.waitForResponse(r => r.url().endsWith('/api/suppliers/register'));
    await page.getByRole('button', { name: 'Submit business for review' }).click(); assert.equal((await sent).status(), 201);
    await page.getByRole('heading', { name: 'Application submitted!' }).waitFor();
    await context.close();
  },
  async 'an administrator reviews the submitted application'() {
    const { page, context } = await open(desktop, 'journey-admin@example.invalid'); await visit(page, '/admin/supplier-applications');
    await page.getByText(applicant).first().waitFor();
    const id = (await api(page, '/api/admin/vendors?q=' + encodeURIComponent(applicant))).body.vendors[0].id;
    const detail = (await api(page, '/api/admin/vendors?id=' + id)).body.vendor;
    assert.equal(detail.offeringModel, 'services');
    const review = await api(page, '/api/admin/supplier-applications', { id, version: detail.reviewVersion, status: 'approved', notes: 'Fixture review evidence recorded by the browser journey.', confirmed: true }, 'PATCH');
    assert.equal(review.status, 200, JSON.stringify(review.body));
    const refused = await api(page, '/api/admin/vendors', { action: 'item', supplierId: id, name: 'Not allowed', description: 'Should be refused', kind: 'Bakery', price: 10, image: '', published: false, madeToOrder: true });
    assert.equal(refused.status, 403, JSON.stringify(refused.body));
    await context.close();
  },
  async 'staff pages and staff APIs refuse a business owner'() {
    const { page, context } = await open(desktop, 'journey-bakery@example.invalid');
    for (const path of ['/dashboard/products/add', '/dashboard/settings/roles-and-permissions/roles']) { await visit(page, path); await page.getByText('This page is for FreshPick staff.').waitFor(); }
    for (const path of ['/api/admin/vendors', '/api/roles', '/api/admin/supplier-applications']) assert.equal((await api(page, path)).status, 403, path);
    await context.close();
    const guest = await open(); for (const path of ['/api/admin/vendors', '/api/suppliers/maker']) assert.equal((await api(guest.page, path)).status, 401, path);
    await guest.context.close();
  },
  async 'unknown pages return 404 with a way back'() {
    const { page, context } = await open(phone);
    for (const path of ['/no-such-page', '/makers/no-such-business', bakery + '/items/no-such-item']) { await visit(page, path, 404); assert(await page.locator('main a[href="/"], main a[href="/discover"]').count(), path); }
    await context.close();
  },
  async 'mobile menu opens, navigates and closes'() {
    const { page, context } = await open(phone); await visit(page, '/');
    await until(async () => { await page.getByRole('button', { name: 'Open menu' }).click({ timeout: 1000 }); return page.locator('#heritage-mobile-menu').isVisible(); }, 'Menu must open');
    await Promise.all([page.waitForURL(url => url.pathname !== '/'), page.locator('#heritage-mobile-menu a[href="/discover"]').first().click()]);
    await until(async () => !(await page.locator('#heritage-mobile-menu').isVisible()), 'Menu must close after navigation');
    await context.close();
  },
  async 'a search with no matches explains what to do next'() {
    const { page, context } = await open(phone); await visit(page, '/discover?q=zzzz-no-match-000');
    await page.getByText(/No matching listings yet/).waitFor();
    assert(await page.locator('main a[href="/discover"]').count(), 'Needs a reset link');
    await context.close();
  },
  async 'analytics counts each action once and never sends private text'() {
    const { page, context } = await open(phone);
    // Builds without a measurement ID have no Analytics; there is nothing to check.
    await visit(page, '/discover?q=journey%20077%201234567&sort=newest');
    if (!process.env.NEXT_PUBLIC_GA_ID) { await context.close(); return 'skipped: NEXT_PUBLIC_GA_ID is not set for this build'; }
    const events = () => page.evaluate(() => (window.dataLayer || []).map(entry => Array.from(entry)).filter(entry => entry[0] === 'event').map(entry => ({ name: entry[1], ...entry[2] })));
    const count = async name => (await events()).filter(event => event.name === name).length;
    await until(async () => await count('page_view') === 1 && await count('search') === 1, 'One page view and one search');
    await visit(page, bakery);
    await until(async () => await count('view_business') === 1 && await count('page_view') === 1, 'One business view');
    await page.locator(`#maker-items a[href="${cake}"]`).first().click();
    await page.waitForURL(url => url.pathname === cake);
    await until(async () => await count('view_item') === 1 && await count('page_view') === 2, 'One product view after moving between pages');
    assert.equal(await count('select_item'), 1);
    await context.route('https://wa.me/**', route => route.abort());
    const link = page.locator('.fp-enquiry').getByRole('link', { name: /WhatsApp/ });
    await link.evaluate(element => element.addEventListener('click', event => event.preventDefault()));
    await link.click();
    assert.deepEqual([await count('whatsapp_click'), await count('product_enquiry'), await count('contact_business')], [1, 1, 0]);
    const sent = JSON.stringify(await page.evaluate(() => (window.dataLayer || []).map(entry => Array.from(entry))));
    assert.doesNotMatch(sent, /1234567|wa\.me|12025550|q=|@/, 'Private text reached Analytics');
    await context.close();
  },
  async 'a failed studio request can be retried without leaving the page'() {
    const { page, context } = await open(desktop, 'journey-bakery@example.invalid'); let fail = true;
    await page.route('**/api/suppliers/maker', route => fail && route.request().method() === 'GET' ? route.fulfill({ status: 503, contentType: 'application/json', body: '{"error":"Unavailable"}' }) : route.continue());
    await visit(page, '/dashboard');
    const retry = page.getByRole('button', { name: 'Try again' }); await retry.waitFor(); fail = false; await retry.click();
    await page.getByRole('button', { name: /Add product/ }).first().waitFor();
    await context.close();
  },
};

let failed = 0;
for (const [name, run] of Object.entries(journeys)) {
  if (only && !name.includes(only)) continue;
  const started = Date.now();
  try { const skipped = await run(); console.log(skipped ? 'SKIP' : 'PASS', name, skipped || Date.now() - started + 'ms'); }
  catch (error) { failed++; console.error('FAIL', name, '\n    ', String(error.message).split('\n').slice(0, 6).join('\n     ')); }
}
await browser.close();
if (failed) { console.error(failed + ' journeys failed'); process.exitCode = 1; }
