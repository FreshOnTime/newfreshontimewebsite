import { bookingRequestMessage, claimInviteMessage, orderRequestMessage, questionRequestMessage, whatsAppHref } from '@/lib/enquiry';
import { colomboDateTime, formatColomboDateTime, neededAtProblem } from '@/lib/sriLankaTime';
import { defaultRequestOptions, requestProducts, whatsAppNumber } from '@/lib/requestOptions';
import { claimToken, newClaimLinkId, readClaimToken } from '@/lib/claimLink';
import { sameBusiness } from '@/lib/listingMatch';
import { bakeriesAndPlatters, coffeeShops, needingLinks, pilotBusinesses, roastersAndOnlineCoffee } from '@/data/pilotBusinesses';
import { seedKeyFor } from '@/lib/pilotSeed';
import { filterCoffee, inTown, townChoices, type CoffeeListing } from '@/lib/coffeeShops';
import { pilotFunnel, pilotStage, type PilotState } from '@/lib/pilotResults';
import { profileChecklist } from '@/lib/profileChecklist';
import { publishBlocker } from '@/lib/claimService';
import { isPublicSitemapPath } from '@/lib/sitemapPaths';
import { safePageLocation } from '@/lib/analytics';
import { prospectIntake } from '@/lib/prospectIntake';
import { eventInput } from '@/lib/growthPlatform';

jest.mock('@/lib/prisma', () => ({ __esModule: true, default: {} }));

describe('WhatsApp messages', () => {
  const at = (date: string, time: string) => formatColomboDateTime(colomboDateTime(date, time)!);

  it('writes the example order', () => {
    expect(orderRequestMessage({
      lines: [{ name: 'Flat white', quantity: 2 }, { name: 'Banana bread', quantity: 1 }],
      fulfilment: 'pickup', when: at('2027-01-09', '10:30'), name: 'Nimal', reference: 'FP-4K7Q',
    })).toBe(['Hi, I found you on FreshPick and would like to order.', '', '2 × Flat white', '1 × Banana bread', 'Pickup: Sat 9 Jan, 10:30 AM', 'Name: Nimal', '', 'Ref: FP-4K7Q'].join('\n'));
  });

  it('writes the example booking', () => {
    expect(bookingRequestMessage({ when: at('2027-01-09', '19:00'), people: 4, name: 'Nimal', reference: 'FP-8M2D' }))
      .toBe(['Hi, I found you on FreshPick and would like to book a table.', '', 'Date: Sat 9 Jan, 7:00 PM', 'People: 4', 'Name: Nimal', '', 'Ref: FP-8M2D'].join('\n'));
  });

  it('adds an estimated total only when every item has a price', () => {
    const order = (second: number | null) => orderRequestMessage({
      lines: [{ name: 'Flat white', quantity: 2, unitPrice: 650 }, { name: 'Banana bread', quantity: 1, unitPrice: second }],
      fulfilment: 'delivery', when: 'Sat 9 Jan, 10:30 AM', name: 'Nimal', note: 'No sugar', reference: 'FP-AAAA',
    });
    expect(order(450)).toContain('Estimated total: LKR 1,750\nDelivery: Sat 9 Jan, 10:30 AM\nName: Nimal\nNote: No sugar');
    expect(order(null)).not.toContain('Estimated total');
  });

  it('keeps a typed order and a question as written', () => {
    expect(orderRequestMessage({ lines: [], typed: '1 grazing board', fulfilment: 'pickup', when: 'x', name: 'A', reference: 'FP-AAAA' })).toContain('\n\n1 grazing board\nPickup: x');
    expect(questionRequestMessage({ text: 'Do you open on Poya?', reference: 'FP-BBBB' }))
      .toBe('Hi, I found you on FreshPick and have a question.\n\nDo you open on Poya?\n\nRef: FP-BBBB');
  });

  it('builds the link and the invitation', () => {
    expect(whatsAppHref('+94771234567', 'Hi & bye')).toBe('https://wa.me/94771234567?text=Hi%20%26%20bye');
    expect(claimInviteMessage('Cafe Kumbuk', 'https://x.test/claim/abc')).toMatch(/Cafe Kumbuk.*https:\/\/x\.test\/claim\/abc$/);
  });
});

describe('Sri Lanka dates and numbers', () => {
  it('saves a local number in international form', () => {
    expect(whatsAppNumber('077 123 4567')).toBe('+94771234567');
    expect(whatsAppNumber('0771234567')).toBe('+94771234567');
    expect(whatsAppNumber('94 77 123 4567')).toBe('+94771234567');
    expect(whatsAppNumber('+94 77 123 4567')).toBe('+94771234567');
    for (const bad of ['', '077', '12345678901234567890', 'call me', '077-123-456']) expect(whatsAppNumber(bad)).toBeNull();
  });

  it('reads times as Sri Lanka time and refuses impossible dates', () => {
    expect(colomboDateTime('2027-01-09', '10:30')!.toISOString()).toBe('2027-01-09T05:00:00.000Z');
    expect(colomboDateTime('2027-02-31', '10:30')).toBeNull();
    expect(colomboDateTime('2027-01-09', '24:00')).toBeNull();
    expect(formatColomboDateTime('2027-01-08T18:30:00Z')).toBe('Sat 9 Jan, 12:00 AM');
  });

  it('refuses past times and short notice', () => {
    const now = new Date('2027-01-09T06:00:00Z'); // 11:30 in Colombo
    expect(neededAtProblem(colomboDateTime('2027-01-09', '11:00')!, 0, now)).toMatch(/future/);
    expect(neededAtProblem(colomboDateTime('2027-01-09', '12:00')!, 0, now)).toBeNull();
    expect(neededAtProblem(colomboDateTime('2027-01-10', '12:00')!, 48, now)).toMatch(/48 hours/);
    expect(neededAtProblem(colomboDateTime('2027-01-11', '12:00')!, 48, now)).toBeNull();
  });

  it('suggests buttons by category', () => {
    expect(defaultRequestOptions('Café')).toEqual(['orders', 'bookings', 'questions']);
    expect(defaultRequestOptions('Restaurant')).toEqual(['bookings', 'questions']);
    for (const category of ['Bakery', 'Grazing / catering', 'Coffee']) expect(defaultRequestOptions(category)).toEqual(['orders', 'questions']);
    expect(defaultRequestOptions('Grocery')).toEqual(['questions']);
  });

  it('keeps items with their own number out of the business order list', () => {
    expect(requestProducts([
      { id: 'a', name: 'A', price: 1, contactWhatsApp: null }, { id: 'b', name: 'B', price: null, contactWhatsApp: '+94770000000' },
    ], '+94771234567')).toEqual([{ id: 'a', name: 'A', price: '1' }]);
  });
});

describe('claim links', () => {
  beforeAll(() => { process.env.JWT_SECRET = 'test_jwt_secret_that_is_long_enough_for_tests'; });

  it('accepts only tokens this server signed', () => {
    const id = newClaimLinkId(), token = claimToken(id);
    expect(readClaimToken(token)).toBe(id);
    expect(readClaimToken(token.slice(0, -1) + (token.endsWith('0') ? '1' : '0'))).toBeNull();
    expect(readClaimToken(newClaimLinkId() + token.slice(16))).toBeNull();
    for (const bad of ['', 'x', undefined]) expect(readClaimToken(bad)).toBeNull();
  });

  it('keeps the original invitation valid independently of the calendar', () => {
    const id = newClaimLinkId(), token = claimToken(id);
    jest.useFakeTimers();
    try {
      jest.setSystemTime(new Date('2040-01-01T00:00:00Z'));
      expect(readClaimToken(token)).toBe(id);
    } finally { jest.useRealTimers(); }
  });

  it('stays out of analytics and the sitemap', () => {
    expect(safePageLocation('https://www.freshpick.lk/claim/' + 'a'.repeat(40) + '?resume=claim')).toBe('https://www.freshpick.lk/claim/link');
    expect(isPublicSitemapPath('/claim/' + 'a'.repeat(40))).toBe(false);
  });

  it('allows independent pilot listings and respects owner removal', () => {
    const pilot = { labels: ['pilot'], reviewStatus: 'pending', consentedAt: null, ownerResponse: null };
    expect(publishBlocker(pilot)).toBeNull();
    expect(publishBlocker({ ...pilot, ownerResponse: 'declined' })).toMatch(/not to be listed/);
    expect(publishBlocker({ ...pilot, consentedAt: new Date(), ownerResponse: 'publish' })).toBeNull();
    expect(publishBlocker({ ...pilot, consentedAt: new Date(), ownerResponse: 'declined' })).toMatch(/not to be listed/);
    expect(publishBlocker({ ...pilot, reviewStatus: 'approved' })).toBeNull();
    expect(publishBlocker({ labels: [], reviewStatus: 'pending' })).toBeNull();
  });
});

describe('the pilot list', () => {
  it('has every business once and no Barista branch', () => {
    expect([bakeriesAndPlatters.length, coffeeShops.length, roastersAndOnlineCoffee.length, needingLinks.length]).toEqual([20, 26, 5, 24]);
    expect(new Set(pilotBusinesses.map(seedKeyFor)).size).toBe(75);
    expect(pilotBusinesses.filter(b => /barista/i.test(b.name))).toEqual([]);
  });

  it('keeps links in their own fields', () => {
    for (const b of pilotBusinesses) {
      if (b.website) expect(b.website).not.toMatch(/instagram\.com|facebook\.com/);
      if (b.instagram) expect(new URL(b.instagram).hostname).toBe('www.instagram.com');
      if (b.facebook) expect(new URL(b.facebook).hostname).toBe('www.facebook.com');
    }
    expect(needingLinks.every(b => !b.website && !b.instagram && !b.facebook)).toBe(true);
  });

  it('matches an existing business by name and area', () => {
    expect(sameBusiness({ name: 'Cafe Kumbuk', area: 'Colombo 07' }, { name: 'Café Kumbuk', area: 'Colombo 7' })).toBe(true);
    expect(sameBusiness({ name: 'Chum\'s Bakes', area: 'Colombo' }, { name: 'Chum’s Bakes', area: null })).toBe(true);
    expect(sameBusiness({ name: 'Damn Fine Coffee', area: 'Colombo 03', aliases: ['Damn Fine Coffee Roasters'] }, { name: 'Damn Fine Coffee Roasters', area: 'Colombo 3' })).toBe(true);
    expect(sameBusiness({ name: 'Seed', area: 'Colombo 07' }, { name: 'Seed', area: 'Colombo 03' })).toBe(false);
    expect(sameBusiness({ name: 'Seed', area: 'Kandy' }, { name: 'Seed', area: 'Colombo' })).toBe(false);
    expect(sameBusiness({ name: 'Cafe Chill Ella', area: 'Ella' }, { name: 'Cafe Chill Nuwara Eliya', area: 'Nuwara Eliya' })).toBe(false);
  });
});

describe('coffee shop filters', () => {
  const shop = (name: string, town: string, orders = false, bookings = false) => ({ name, town, orders, bookings, listing: { id: name } }) as unknown as CoffeeListing;
  const shops = [shop('Kumbuk', 'Colombo 07', true, true), shop('Kiku', 'Colombo 05', true), shop('StarBREW', 'Kandy', false, true)];
  const names = (filters: Parameters<typeof filterCoffee>[1]) => filterCoffee(shops, filters).map(s => s.name);

  it('filters by name, town and what the shop takes', () => {
    expect(names({ town: 'Colombo' })).toEqual(['Kumbuk', 'Kiku']);
    expect(names({ town: 'Colombo 07' })).toEqual(['Kumbuk']);
    expect(names({ orders: true })).toEqual(['Kumbuk', 'Kiku']);
    expect(names({ bookings: true, town: 'Kandy' })).toEqual(['StarBREW']);
    expect(names({ q: 'ki' })).toEqual(['Kiku']);
    expect(inTown('Colombo', 'Colombo 07')).toBe(false);
    expect(townChoices(shops)).toEqual(['Colombo', 'Colombo 05', 'Colombo 07', 'Kandy']);
  });
});

describe('pilot results', () => {
  const state: PilotState = { ownerResponse: null, respondedViaLink: false, messaged: false, hasLink: false, live: false, claimed: false, claimPending: false, profileComplete: false, consented: false };

  it('names the current stage', () => {
    expect(pilotStage(state)).toBe('not_messaged');
    expect(pilotStage({ ...state, hasLink: true })).toBe('link_ready');
    expect(pilotStage({ ...state, messaged: true })).toBe('messaged');
    expect(pilotStage({ ...state, messaged: true, consented: true, ownerResponse: 'publish' })).toBe('publish_waiting');
    expect(pilotStage({ ...state, claimPending: true })).toBe('claim_waiting');
    expect(pilotStage({ ...state, live: true, claimed: true })).toBe('claimed');
    expect(pilotStage({ ...state, live: true, claimed: true, profileComplete: true })).toBe('complete');
    expect(pilotStage({ ...state, ownerResponse: 'declined' })).toBe('declined');
  });

  it('counts each step among messaged businesses, so percentages never exceed 100', () => {
    const funnel = pilotFunnel([
      { ...state, replied: false },
      { ...state, messaged: true, replied: false },
      { ...state, messaged: true, replied: true, live: true, claimed: true },
      { ...state, respondedViaLink: true, replied: true },
      { ...state, replied: true }, // used the public button
    ]);
    expect(funnel).toMatchObject({
      total: 5, unprompted: 1,
      messaged: { count: 3, percent: 60 }, replied: { count: 2, percent: 66.7 }, approved: { count: 1, percent: 33.3 }, claimed: { count: 1, percent: 33.3 },
    });
    expect(pilotFunnel([]).messaged).toEqual({ count: 0, percent: null });
  });

  it('calls a profile complete only with a photo, description, town, contact and three priced products', () => {
    const full = { businessLogo: 'https://x.test/a.jpg', makerBio: 'Coffee', makerTown: 'Kandy', makerWhatsApp: '+94771234567' };
    const priced = [{ price: 100 }, { price: '200' }, { price: 300 }];
    expect(profileChecklist(full, priced).complete).toBe(true);
    expect(profileChecklist(full, [...priced.slice(0, 2), { price: null }])).toMatchObject({ products: true, prices: false, complete: false });
    expect(profileChecklist({ ...full, businessLogo: null }, priced)).toMatchObject({ photo: false, complete: false });
    expect(profileChecklist({ ...full, businessLogo: null, businessCover: 'https://x.test/c.jpg' }, priced).complete).toBe(true);
  });
});

describe('intake and tracking', () => {
  it('saves Instagram and Facebook links, and checks which site they are on', () => {
    const row = { name: 'Cafe', category: 'Café', area: 'Kandy', products: '', sourceUrl: 'https://www.instagram.com/cafe/', website: '', notes: 'From owner' };
    expect(prospectIntake.parse({ ...row, instagram: 'https://www.instagram.com/cafe/', facebook: 'https://www.facebook.com/cafe' }))
      .toMatchObject({ instagram: 'https://www.instagram.com/cafe/', facebook: 'https://www.facebook.com/cafe' });
    expect(prospectIntake.safeParse(row).success).toBe(true);
    expect(prospectIntake.safeParse({ ...row, instagram: 'https://evil.test/cafe' }).success).toBe(false);
    expect(prospectIntake.safeParse({ ...row, facebook: 'https://facebook.com.evil.test/cafe' }).success).toBe(false);
  });

  it('records views and clicks for a listing as well as a business', () => {
    const session = 'e8d77637-5531-4d62-b028-80252ee04fd0';
    expect(eventInput.safeParse({ prospectId: 'p', kind: 'profile_view', session }).success).toBe(true);
    expect(eventInput.safeParse({ prospectId: 'p', kind: 'contact_click', session }).success).toBe(true);
    expect(eventInput.safeParse({ kind: 'profile_view', session }).success).toBe(false);
    expect(eventInput.safeParse({ prospectId: 'p', supplierId: 's', kind: 'profile_view', session }).success).toBe(false);
    expect(eventInput.safeParse({ prospectId: 'p', itemId: 'i', kind: 'item_view', session }).success).toBe(false);
  });
});
