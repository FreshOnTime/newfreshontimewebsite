import { businessEnquiry, clampQuantity, emailHref, enquiryTotal, formatLkr, productEnquiry, whatsAppHref } from '@/lib/enquiry';
import { businessSetup, businessPresentation } from '@/lib/businessPresentation';
import { serviceLabels, sellsProducts } from '@/lib/offeringModel';
import { absoluteUrl } from '@/lib/config/site';

const path = '/makers/demo/items/cake';

describe('product enquiry', () => {
  it('writes the agreed message with every known field', () => {
    expect(productEnquiry([{ name: 'Tea & cake', quantity: 3, option: 'Large', unitPrice: '1490.50' }], path)).toBe([
      'Hi, I found your business on Freshpick and would like to enquire about the following product.',
      '',
      'Product: Tea & cake',
      'Quantity: 3',
      'Selected Option: Large',
      'Estimated Total: LKR 4,471.50',
      'Product Link: ' + absoluteUrl(path),
      '',
      'Could you please confirm availability and delivery options?',
      '',
      'Thank you.',
    ].join('\n'));
  });
  it('leaves out fields without valid data', () => {
    const message = productEnquiry([{ name: 'Cake', option: '  ', unitPrice: null }], path);
    expect(message).not.toMatch(/Quantity|Selected Option|Estimated Total|undefined|null|NaN/);
  });
  it('never shows a partial or invented total', () => {
    expect(enquiryTotal([{ name: 'A', unitPrice: 10 }, { name: 'B', unitPrice: null }])).toBeUndefined();
    expect(enquiryTotal([{ name: 'A', unitPrice: 0 }])).toBeUndefined();
    expect(enquiryTotal([{ name: 'A', unitPrice: 'abc' }])).toBeUndefined();
    expect(enquiryTotal([])).toBeUndefined();
  });
  it('adds prices without floating point drift', () => {
    expect(enquiryTotal([{ name: 'A', unitPrice: '0.10', quantity: 3 }, { name: 'B', unitPrice: '0.20' }])).toBe(0.5);
    expect(formatLkr(1490)).toBe('LKR 1,490');
  });
  it('keeps quantity between 1 and 999', () => {
    expect([0, -4, 2.9, 5000, NaN].map(clampQuantity)).toEqual([1, 1, 2, 999, 1]);
  });
  it('encodes text and refuses incomplete numbers', () => {
    const message = productEnquiry([{ name: 'Kiribath & සම්බෝල #1' }], path);
    const url = new URL(whatsAppHref('+94771234567', message)!);
    expect(url.pathname).toBe('/94771234567');
    expect(url.searchParams.get('text')).toBe(message);
    for (const phone of [null, '', '0771234567', '+94 XX XXX XXXX', 'javascript:alert(1)']) expect(whatsAppHref(phone, message)).toBeUndefined();
    expect(emailHref('shop@example.com', 'Tea\r\nBcc: x', 'Hi')).not.toMatch(/[\r\n]/);
  });
  it('does not claim a product on a business enquiry', () => {
    expect(businessEnquiry('/makers/demo')).not.toMatch(/product|quantity/i);
  });
});

describe('what a business offers', () => {
  it('only treats an explicit services choice as service-only', () => {
    expect(sellsProducts({ offeringModel: 'services' })).toBe(false);
    for (const offeringModel of ['products', 'both', null, undefined]) expect(sellsProducts({ offeringModel })).toBe(true);
  });
  it('asks a service-only business for services, never for products', () => {
    const keys = businessSetup({ offeringModel: 'services' }, 0).map(step => step.key);
    expect(keys).toContain('services');
    expect(keys).not.toContain('offerings');
    expect(businessSetup({ offeringModel: 'services', businessOfferingLabels: ['Catering'] }, 0).find(step => step.key === 'services')?.complete).toBe(true);
    expect(businessPresentation('bakery', 'services').navigation).toBe('Services');
  });
  it('accepts short service names and removes duplicates', () => {
    expect(serviceLabels.parse(['Wedding catering', 'wedding catering', 'Classes'])).toEqual(['Wedding catering', 'Classes']);
    expect(serviceLabels.safeParse(['<script>']).success).toBe(false);
    expect(serviceLabels.safeParse(Array.from({ length: 9 }, (_, i) => 'Service ' + i)).success).toBe(false);
  });
});
