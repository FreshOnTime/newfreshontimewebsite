/**
 * The claim flow and WhatsApp requests, end to end through the route handlers and a real database.
 * Run with CLAIM_FLOW_DB_TEST=1 and a local database named freshpick_test (CI does).
 */
import { NextRequest } from 'next/server';
import { randomUUID } from 'node:crypto';
import prisma from '@/lib/prisma';
import { signAccessToken } from '@/lib/jwt';
import { POST as maps } from '@/app/api/admin/discovery-prospects/maps/route';
import { POST as answer } from '@/app/api/claim/[token]/route';
import { POST as publicAnswer } from '@/app/api/claim/listing/[id]/route';
import { GET as adminDetail, PATCH as adminEdit, POST as adminAction } from '@/app/api/admin/discovery-prospects/[id]/route';
import { PATCH as review } from '@/app/api/admin/discovery-prospects/route';
import { POST as createRequest } from '@/app/api/requests/route';
import { GET as ownerList, PATCH as ownerStatus, PUT as ownerSettings } from '@/app/api/business/requests/route';
import { POST as track } from '@/app/api/discovery/events/route';
import { GET as adminList } from '@/app/api/admin/requests/route';
import { pilotResults } from '@/lib/pilotResults';
import { seedPilot } from '@/lib/pilotSeed';
import { colomboDay } from '@/lib/sriLankaTime';
import ClaimLinkPage, { generateMetadata } from '@/app/claim/[token]/page';
import PlacePage from '@/app/places/[id]/page';

jest.mock('next/server', () => jest.requireActual('next/server'));
jest.mock('@/components/discovery/HomeCover.module.css', () => ({}));
// React's request cache only exists inside Next.
jest.mock('react', () => ({ ...jest.requireActual('react'), cache: <T,>(fn: T) => fn }));

const enabled = process.env.CLAIM_FLOW_DB_TEST === '1';
const run = enabled ? describe : describe.skip;
const origin = 'http://localhost:3000';
const run_id = randomUUID().slice(0, 8);
let ip = 0;

type User = { id: string; role: string };
function request(path: string, method: string, body?: object, user?: User) {
  return new NextRequest(origin + path, {
    method,
    headers: {
      host: 'localhost:3000', origin, 'content-type': 'application/json', 'x-forwarded-for': `10.0.0.${++ip % 250}`,
      ...(user ? { cookie: 'accessToken=' + signAccessToken({ userId: user.id, role: user.role }) } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
}
const params = <T,>(value: T) => ({ params: Promise.resolve(value) });
const body = async (response: Response) => ({ status: response.status, ...await response.json() });
const tomorrow = () => colomboDay(Date.now() + 86400000);

run('claim flow and WhatsApp requests', () => {
  const listings: string[] = [], users: string[] = [], suppliers: string[] = [];
  let admin: User;

  async function user(role: 'customer' | 'admin' | 'supplier' = 'customer', supplierId?: string) {
    const row = await prisma.user.create({ data: { firstName: 'Test', lastName: role, email: `${role}-${randomUUID()}@example.test`, role, supplierId } });
    users.push(row.id);
    return { id: row.id, role };
  }
  async function listing(name: string, extra: object = {}) {
    const row = await prisma.discoveryProspect.create({
      data: { id: randomUUID(), name: `${name} ${run_id}`, category: 'Café', area: 'Kandy', products: 'Coffee', sourceUrl: '', labels: ['pilot'], website: 'https://example.test/', ...extra },
    });
    listings.push(row.id);
    return row;
  }
  const act = (id: string, payload: object) => adminAction(request('/api/admin/discovery-prospects/' + id, 'POST', payload, admin), params({ id }));
  const detail = async (id: string) => body(await adminDetail(request('/api/admin/discovery-prospects/' + id, 'GET', undefined, admin), params({ id })));
  async function link(id: string) {
    const made = await body(await act(id, { action: 'createLink' }));
    expect(made.status).toBe(200);
    return made.link.url.split('/claim/')[1] as string;
  }
  const press = (token: string, payload: object, as?: User) => answer(request('/api/claim/' + token, 'POST', payload, as), params({ token }));
  const details = (name: string, extra: object = {}) => ({ name, area: 'Kandy', description: 'Coffee and cake', whatsapp: '077 123 4567', options: ['orders', 'bookings', 'questions'], ...extra });
  const row = (id: string) => prisma.discoveryProspect.findUniqueOrThrow({ where: { id } });

  beforeAll(async () => {
    const db = new URL(process.env.DATABASE_URL!);
    expect(['localhost', '127.0.0.1']).toContain(db.hostname);
    expect(db.pathname).toBe('/freshpick_test');
    admin = await user('admin');
  });

  afterAll(async () => {
    await prisma.discoveryProspect.deleteMany({ where: { id: { in: listings } } });
    const owned = await prisma.user.findMany({ where: { id: { in: users }, supplierId: { not: null } }, select: { supplierId: true } });
    await prisma.notification.deleteMany({ where: { targetUserId: { in: users } } });
    await prisma.auditLog.deleteMany({ where: { userId: { in: users } } });
    await prisma.user.deleteMany({ where: { id: { in: users } } });
    await prisma.supplier.deleteMany({ where: { id: { in: [...suppliers, ...owned.map(o => o.supplierId!)] } } });
    await prisma.$disconnect();
  });

  it('previews regional places, protects the preview and never restores a removed business', async () => {
    const path='/api/admin/discovery-prospects/maps';
    const call=async (payload:object)=>body(await maps(request(path,'POST',payload,admin)));
    const feature={
      id:randomUUID(), geometry:{type:'Point',coordinates:[79.862,6.927]},
      properties:{names:{primary:'Bakery '+run_id},basic_category:'bakery',sources:[{dataset:'meta'}],
        addresses:[{country:'LK',region:'Western Province',locality:'Colombo'}]},
    };
    const search={action:'overture',filters:{radius:5,groups:['Bakeries']},features:[feature,feature]};
    const preview=await call(search);
    expect(preview.rows).toHaveLength(1);
    expect(preview.duplicates).toBe(1);
    const save={action:'save',publish:true,rows:preview.rows};
    expect((await call({...save,rows:[{...preview.rows[0],name:'Modified'}]})).status).toBe(400);
    const result=await call(save);
    expect(result.ids).toHaveLength(1);
    const id=result.ids[0];
    listings.push(id);
    expect(await row(id)).toMatchObject({reviewStatus:'approved',consentedAt:null,claimLinkId:expect.any(String),claimLinkExpiresAt:null});
    expect((await call(save)).ids).toEqual([]);
    await prisma.discoveryProspect.update({where:{id},data:{reviewStatus:'rejected',permissionStatus:'denied',ownerResponse:'declined'}});
    expect((await call({...search,features:[{...feature,id:randomUUID()}]})).rows).toEqual([]);
  });

  it('opening the link records nothing; only a button press does', async () => {
    const place = await listing('Preview Only');
    const token = await link(place.id);
    const before = await row(place.id);
    await generateMetadata(params({ token }));
    await ClaimLinkPage(params({ token }));
    expect(await row(place.id)).toEqual(before);
    expect(before.respondedAt).toBeNull();
  });

  it('rejects forged and replaced links but ignores legacy expiry dates', async () => {
    const place = await listing('Link Rules');
    const old = await link(place.id);
    expect((await press(old.slice(0, -2) + 'zz', { action: 'decline' })).status).toBe(404);
    const current = await link(place.id);
    expect((await press(old, { action: 'decline' })).status).toBe(410);
    expect((await row(place.id)).claimLinkExpiresAt).toBeNull();
    await prisma.discoveryProspect.update({ where: { id: place.id }, data: { claimLinkExpiresAt: new Date(Date.now() - 1000) } });
    expect((await press(current, { action: 'decline' })).status).toBe(200);
    expect((await row(place.id)).ownerResponse).toBe('declined');
  });

  it('claims, approves in one step, redirects the old page, then takes and confirms requests', async () => {
    const name = `Claimed Cafe ${run_id}`;
    const place = await listing('Claimed Cafe');
    const token = await link(place.id);
    expect((await body(await act(place.id, { action: 'markMessaged' }))).status).toBe(200);

    // Admin publication leaves the listing independent and keeps its private invitation valid.
    const early = await review(request('/api/admin/discovery-prospects', 'PATCH', { id: place.id, version: (await row(place.id)).updatedAt.toISOString(), decision: 'approved', notes: 'x', confirmed: true }, admin));
    expect(early.status).toBe(200);
    expect(await row(place.id)).toMatchObject({
      reviewStatus: 'approved', permissionStatus: 'cleared', consentedAt: null,
      canonicalSupplierId: null, ownerResponse: null,
    });

    const owner = await user();
    expect((await press(token, { action: 'claim', ...details(name) })).status).toBe(401);
    expect((await body(await press(token, { action: 'claim', ...details(name, { whatsapp: '123' }) }, owner))).error).toMatch(/WhatsApp number/);
    expect((await press(token, { action: 'claim', ...details(name) }, owner)).status).toBe(200);
    expect((await row(place.id)).reviewStatus).toBe('approved');

    const screen = await detail(place.id);
    expect(screen.claims).toHaveLength(1);
    expect(screen.proposed).toMatchObject({ name, whatsapp: '+94771234567', options: ['orders', 'bookings', 'questions'] });
    const claim = screen.claims[0];
    const approved = await body(await act(place.id, { action: 'approve', claimId: claim.id, version: claim.updatedAt, details: screen.proposed }));
    expect(approved).toMatchObject({ status: 200, result: { live: true, linkedExisting: false } });

    const account = await prisma.user.findUniqueOrThrow({ where: { id: owner.id }, include: { supplier: true } });
    expect(account.role).toBe('supplier');
    expect(account.supplier).toMatchObject({
      name, makerTown: 'Kandy', makerWhatsApp: '+94771234567', makerPublished: true, applicationStatus: 'approved', businessType: 'cafe',
      businessWebsite: 'https://example.test/', requestOptions: ['orders', 'bookings', 'questions'],
    });
    const handle = account.supplier!.makerHandle!;
    await expect(PlacePage(params({ id: place.id }))).rejects.toMatchObject({ digest: expect.stringContaining(`/makers/${handle};308`) });
    expect(await prisma.notification.findFirst({ where: { targetUserId: owner.id } })).toMatchObject({ title: 'Your page is live' });

    const business: User = { id: owner.id, role: 'supplier' };
    const supplierId = account.supplier!.id;
    const send = async (payload: object) => body(await createRequest(request('/api/requests', 'POST', { supplierId, ...payload })));

    // Without products the customer types the order.
    const order = await send({ type: 'order', typed: '2 × Flat white', fulfilment: 'pickup', date: tomorrow(), time: '10:30', name: 'Nimal' });
    expect(order.status).toBe(201);
    expect(order.reference).toMatch(/^FP-[2-9A-HJ-NP-Z]{4}$/);
    expect(order.href).toMatch(/^https:\/\/wa\.me\/94771234567\?text=/);
    expect(decodeURIComponent(order.href.split('?text=')[1])).toBe(order.message);
    expect(order.message).toContain('would like to order.\n\n2 × Flat white\nPickup: ');

    // With products, names and prices come from the database.
    const item = await prisma.makerItem.create({ data: { supplierId, slug: 'bread', name: 'Banana bread', description: 'Loaf', kind: 'Bakery', price: 450 } });
    const priced = await send({ type: 'order', items: [{ id: item.id, quantity: 3 }], fulfilment: 'delivery', date: tomorrow(), time: '09:00', name: 'Nimal' });
    expect(priced.message).toContain('3 × Banana bread\nEstimated total: LKR 1,350\nDelivery: ');
    expect((await send({ type: 'order', typed: 'free text', fulfilment: 'pickup', date: tomorrow(), time: '09:00', name: 'N' })).error).toMatch(/at least one item/);
    expect((await send({ type: 'order', items: [{ id: 'not-theirs', quantity: 1 }], fulfilment: 'pickup', date: tomorrow(), time: '09:00', name: 'N' })).status).toBe(409);

    const booking = await send({ type: 'booking', date: tomorrow(), time: '19:00', people: 4, name: 'Nimal' });
    expect(booking.message).toMatch(/would like to book a table\.\n\nDate: \w{3} \d{1,2} \w{3}, 7:00 PM\nPeople: 4\nName: Nimal\n\nRef: FP-/);
    const question = await send({ type: 'question', text: 'Do you open on Poya days?' });
    expect(question.status).toBe(201);

    expect((await send({ type: 'booking', date: colomboDay(Date.now() - 86400000), time: '19:00', people: 2, name: 'N' })).error).toMatch(/future/);
    expect((await ownerSettings(request('/api/business/requests', 'PUT', { options: ['orders', 'bookings'], noticeHours: 48 }, business), {})).status).toBe(200);
    expect((await send({ type: 'booking', date: tomorrow(), time: '19:00', people: 2, name: 'N' })).error).toMatch(/48 hours/);
    expect((await send({ type: 'question', text: 'Hello?' })).status).toBe(409);

    // The owner sees everything together, newest first, and confirms one.
    const inbox = await body(await ownerList(request('/api/business/requests', 'GET', undefined, business), {}));
    expect(inbox.newCount).toBe(4);
    expect(inbox.requests.map((r: { type: string }) => r.type)).toEqual(['question', 'booking', 'order', 'order']);
    const confirmed = inbox.requests.find((r: { type: string }) => r.type === 'booking');
    expect((await ownerStatus(request('/api/business/requests', 'PATCH', { id: confirmed.id, status: 'confirmed' }, business), {})).status).toBe(200);

    // The menu asks for a count even while an application is under review: zero, not an error.
    const applying = await prisma.supplier.create({ data: { name: `Applying ${run_id}`, contactName: 'A', phone: '+94776666666', applicationStatus: 'pending', status: 'inactive' } });
    suppliers.push(applying.id);
    const applicant = await user('supplier', applying.id);
    expect(await body(await ownerList(request('/api/business/requests?count=1', 'GET', undefined, applicant), {}))).toEqual({ status: 200, newCount: 0 });
    expect((await ownerList(request('/api/business/requests', 'GET', undefined, applicant), {})).status).toBe(403);

    // Another business cannot touch it.
    const other = await prisma.supplier.create({ data: { name: `Other ${run_id}`, contactName: 'O', phone: '+94770000000' } });
    suppliers.push(other.id);
    const stranger = await user('supplier', other.id);
    expect((await ownerStatus(request('/api/business/requests', 'PATCH', { id: confirmed.id, status: 'declined' }, stranger), {})).status).toBe(404);

    const all = await body(await adminList(request('/api/admin/requests?business=s:' + supplierId, 'GET', undefined, admin)));
    expect(all.total).toBe(4);

    expect((await track(request('/api/discovery/events', 'POST', { supplierId, kind: 'contact_click', session: randomUUID() }))).status).toBe(202);
    const results = await pilotResults();
    expect(results.rows.find(r => r.id === place.id)).toMatchObject({
      stage: 'claimed', messaged: true, replied: true, live: true, claimed: true,
      activity: { views: 0, clicks: 1, orders: 2, bookings: 1, questions: 1, confirmed: 1 },
    });
  });

  it('links a claim to the owner’s existing page without overwriting it', async () => {
    const existing = await prisma.supplier.create({ data: { name: `Old Name ${run_id}`, contactName: 'Owner', phone: '+94772222222', makerBio: 'My own words', makerTown: 'Galle', makerWhatsApp: '+94772222222' } });
    suppliers.push(existing.id);
    const owner = await user('supplier', existing.id);
    const place = await listing('Second Listing');
    const token = await link(place.id);
    await press(token, { action: 'claim', ...details(place.name) }, owner);
    const claim = (await detail(place.id)).claims[0];
    const count = await prisma.supplier.count();
    const approved = await body(await act(place.id, { action: 'approve', claimId: claim.id, version: claim.updatedAt, details: details(place.name, { whatsapp: '+94771234567' }) }));
    expect(approved.result).toMatchObject({ linkedExisting: true, supplierId: existing.id });
    expect(await prisma.supplier.count()).toBe(count);
    expect(await prisma.supplier.findUniqueOrThrow({ where: { id: existing.id } }))
      .toMatchObject({ name: `Old Name ${run_id}`, makerBio: 'My own words', makerTown: 'Galle', makerWhatsApp: '+94772222222', requestOptions: ['orders', 'bookings', 'questions'] });
  });

  it('warns before creating a second page with the same name or number', async () => {
    const existing = await prisma.supplier.create({ data: { name: `Twin Cafe ${run_id}`, contactName: 'O', phone: '+94773333333', makerTown: 'Kandy' } });
    suppliers.push(existing.id);
    const place = await listing('Twin Cafe');
    const owner = await user();
    await press(await link(place.id), { action: 'claim', ...details(place.name, { whatsapp: '0774444444' }) }, owner);
    const claim = (await detail(place.id)).claims[0];
    const refused = await body(await act(place.id, { action: 'approve', claimId: claim.id, version: claim.updatedAt, details: details(place.name, { whatsapp: '+94774444444' }) }));
    expect(refused).toMatchObject({ status: 409, existing: { id: existing.id } });
    const linked = await body(await act(place.id, { action: 'approve', claimId: claim.id, version: claim.updatedAt, details: details(place.name, { whatsapp: '+94774444444' }), linkSupplierId: existing.id }));
    expect(linked.status).toBe(200);
    expect((await prisma.user.findUniqueOrThrow({ where: { id: owner.id } })).supplierId).toBe(existing.id);
  });

  it('“Publish it for now” keeps the listing private until the admin’s final check', async () => {
    const place = await listing('Publish Later');
    const token = await link(place.id);
    expect((await press(token, { action: 'publish', ...details(place.name, { area: 'Peradeniya' }) })).status).toBe(200);
    let current = await row(place.id);
    // Nothing is applied or published yet.
    expect(current).toMatchObject({ reviewStatus: 'pending', area: 'Kandy', whatsapp: null, ownerResponse: 'publish' });
    const screen = await detail(place.id);
    expect(screen.proposed).toMatchObject({ area: 'Peradeniya', whatsapp: '+94771234567' });
    expect((await act(place.id, { action: 'publish', version: current.updatedAt.toISOString(), details: screen.proposed })).status).toBe(200);
    current = await row(place.id);
    expect(current).toMatchObject({ reviewStatus: 'approved', area: 'Peradeniya', whatsapp: '+94771234567', requestOptions: ['orders', 'bookings', 'questions'] });
    await expect(PlacePage(params({ id: place.id }))).resolves.toBeTruthy();

    // Its public page takes requests, and views are recorded.
    const question = await body(await createRequest(request('/api/requests', 'POST', { prospectId: place.id, type: 'question', text: 'Open today?' })));
    expect(question.status).toBe(201);
    expect((await track(request('/api/discovery/events', 'POST', { prospectId: place.id, kind: 'profile_view', session: randomUUID() }))).status).toBe(202);
    expect((await pilotResults()).rows.find(r => r.id === place.id)).toMatchObject({ stage: 'live', activity: { views: 1, questions: 1 } });
  });

  it('“Ask for changes” leaves the listing alone and an admin edit answers it', async () => {
    const place = await listing('Change Me');
    const token = await link(place.id);
    expect((await press(token, { action: 'changes', note: 'We are on Temple Road now.' })).status).toBe(200);
    let current = await row(place.id);
    expect(current).toMatchObject({ ownerResponse: 'changes', needsReview: true, reviewStatus: 'pending', consentedAt: null });
    expect((await detail(place.id)).submission.note).toBe('We are on Temple Road now.');
    const edited = await adminEdit(request('/api/admin/discovery-prospects/' + place.id, 'PATCH', {
      version: current.updatedAt.toISOString(), name: current.name, category: 'Café', area: 'Kandy', description: 'On Temple Road',
      website: '', instagram: 'https://www.instagram.com/changeme/', facebook: '', tiktok: '', whatsapp: '077 123 4567', options: ['questions'],
    }, admin), params({ id: place.id }));
    expect(edited.status).toBe(200);
    current = await row(place.id);
    expect(current).toMatchObject({ products: 'On Temple Road', website: null, instagram: 'https://www.instagram.com/changeme/', whatsapp: '+94771234567', needsReview: false });
  });

  it('“Don’t list us” hides the listing and the import never adds it again', async () => {
    const business = { name: `No Thanks ${run_id}`, category: 'Café' as const, area: 'Ella', products: 'Coffee' };
    expect((await seedPilot(prisma, [business])).created).toEqual([business.name]);
    const place = await prisma.discoveryProspect.findFirstOrThrow({ where: { name: business.name } });
    listings.push(place.id);
    const token = await link(place.id);
    expect((await press(token, { action: 'decline' })).status).toBe(200);
    expect(await row(place.id)).toMatchObject({ reviewStatus: 'rejected', permissionStatus: 'denied', ownerResponse: 'declined' });
    // Even if an admin renamed it, the import still knows it.
    await prisma.discoveryProspect.update({ where: { id: place.id }, data: { area: 'Ella town' } });
    expect(await seedPilot(prisma, [business])).toMatchObject({ created: [], unchanged: [business.name] });
    expect(await prisma.discoveryProspect.count({ where: { name: business.name } })).toBe(1);
    const blocked = await review(request('/api/admin/discovery-prospects', 'PATCH', { id: place.id, version: (await row(place.id)).updatedAt.toISOString(), decision: 'approved', notes: 'x', confirmed: true }, admin));
    expect(blocked.status).toBe(409);
  });

  it('asks public claimants how they are connected, and never lets them hide a listing', async () => {
    const place = await listing('Public Listing', { labels: [], reviewStatus: 'approved', permissionStatus: 'cleared', reviewedAt: new Date() });
    const press = (payload: object, as?: User) => publicAnswer(request('/api/claim/listing/' + place.id, 'POST', payload, as), params({ id: place.id }));
    const owner = await user();
    expect((await press({ action: 'claim', ...details(place.name) }, owner)).status).toBe(400);
    expect((await press({ action: 'publish', ...details(place.name) })).status).toBe(400);
    expect((await press({ action: 'decline', connection: 'I am the manager here.' })).status).toBe(400);
    expect((await press({ action: 'decline', connection: 'I am the manager here.', contact: '077 123 4567' })).status).toBe(200);
    expect(await row(place.id)).toMatchObject({ reviewStatus: 'approved', ownerResponse: 'changes', needsReview: true });
    expect((await press({ action: 'claim', ...details(place.name), connection: 'I am the owner of this cafe.' }, owner)).status).toBe(200);
    expect(await prisma.businessClaim.findFirst({ where: { prospectId: place.id } })).toMatchObject({ source: 'public', evidence: 'I am the owner of this cafe.', status: 'pending' });
  });
});
