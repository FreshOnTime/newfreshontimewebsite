import { contactChannel, flushWaitingEvents, safePageLocation, trackContact, trackEvent } from '@/lib/analytics';
import { offeringJsonLd } from '@/lib/searchDiscovery';
import { businessJsonLd } from '@/lib/businessPresentation';

const gtag = jest.fn();
function visit(href: string, ready = true) {
  Object.assign(global, { window: { location: { href }, ...(ready ? { gtag } : {}) } });
}
beforeEach(() => gtag.mockClear());
afterAll(() => { delete (global as { window?: unknown }).window; });

describe('analytics privacy', () => {
  it('drops search text, tokens and redirect targets from page addresses', () => {
    expect(safePageLocation('https://www.freshpick.lk/discover?q=077%201234567&area=my+street&type=bakery&utm_source=x'))
      .toBe('https://www.freshpick.lk/discover?type=bakery&utm_source=x');
    expect(safePageLocation('https://www.freshpick.lk/newsletter/confirm?token=secret')).toBe('https://www.freshpick.lk/newsletter/confirm');
    expect(safePageLocation('https://www.freshpick.lk/collections/secret-token')).toBe('https://www.freshpick.lk/collections/shared');
    expect(safePageLocation('https://www.freshpick.lk/a#token=secret')).not.toContain('secret');
  });
  it('adds the safe address to every event and leaves out empty values', () => {
    visit('https://www.freshpick.lk/discover?q=private+words');
    trackEvent('search', { results: 0, list: '/discover', category: undefined });
    expect(gtag).toHaveBeenCalledWith('event', 'search', { results: 0, list: '/discover', page_location: 'https://www.freshpick.lk/discover' });
  });
  it('never sends the phone number, address or message inside a contact link', () => {
    visit('https://www.freshpick.lk/makers/demo');
    trackContact('https://wa.me/94771234567?text=Hello', 'business-1', 'item-1');
    trackContact('mailto:owner@example.com?subject=x', 'business-1');
    expect(JSON.stringify(gtag.mock.calls)).not.toMatch(/9477|owner@|Hello/);
  });
});

describe('analytics counting', () => {
  it('counts one press once in each group', () => {
    visit('https://www.freshpick.lk/x');
    const names = () => gtag.mock.calls.map(call => call[1]);
    trackContact('https://wa.me/94771234567', 'b', 'i');
    expect(names()).toEqual(['whatsapp_click', 'product_enquiry']);
    gtag.mockClear(); trackContact('https://wa.me/94771234567', 'b');
    expect(names()).toEqual(['whatsapp_click', 'contact_business']);
    gtag.mockClear(); trackContact('tel:+94771234567', 'b', 'i');
    expect(names()).toEqual(['product_enquiry']);
    gtag.mockClear(); trackContact(undefined, 'b'); trackContact('javascript:alert(1)', 'b');
    expect(names()).toEqual([]);
    expect(contactChannel('https://example.com')).toBe('website');
  });
  it('holds events until Analytics starts, then sends each once', () => {
    visit('https://www.freshpick.lk/x', false);
    trackEvent('view_business', { business_id: 'b' });
    expect(gtag).not.toHaveBeenCalled();
    visit('https://www.freshpick.lk/x');
    flushWaitingEvents(); flushWaitingEvents();
    expect(gtag).toHaveBeenCalledTimes(1);
  });
  it('does not break the page when Analytics throws', () => {
    visit('https://www.freshpick.lk/x'); gtag.mockImplementationOnce(() => { throw new Error('blocked'); });
    expect(() => trackEvent('view_business')).not.toThrow();
  });
});

describe('structured data states only published facts', () => {
  const item = { path: '/makers/demo/items/cake', name: 'Cake', description: 'Fresh', kind: 'Bakery', venue: false, makerHandle: 'demo' };
  it('adds the published price in LKR, without stock or rating claims', () => {
    const data = offeringJsonLd({ ...item, price: '1490.5' });
    expect(data).toMatchObject({ offers: { '@type': 'Offer', price: '1490.50', priceCurrency: 'LKR' } });
    expect(JSON.stringify(data)).not.toMatch(/availability|InStock|aggregateRating|review/i);
  });
  it.each([null, undefined, '0', 'abc'])('adds no offer when the price is %s', price => {
    expect(offeringJsonLd({ ...item, price })).not.toHaveProperty('offers');
  });
  it('describes services only for a service-only business', () => {
    const business = { name: 'Demo', makerHandle: 'demo', businessOfferingLabels: ['Wedding catering'] };
    expect(businessJsonLd({ ...business, offeringModel: 'services' }).mainEntity).toMatchObject({ makesOffer: [{ itemOffered: { '@type': 'Service', name: 'Wedding catering' } }] });
    expect(businessJsonLd({ ...business, offeringModel: 'both' }).mainEntity).not.toHaveProperty('makesOffer');
  });
});
