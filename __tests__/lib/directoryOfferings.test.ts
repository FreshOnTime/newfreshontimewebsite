import { shouldListOfferings } from '@/lib/directoryOfferings';
import { notificationEmail } from '@/lib/services/emailLayout';

const browse = {
  mode: 'all', articlesOnly: false, providersOnly: false,
  keyword: false, itemFilter: false, department: false,
} as const;

it('keeps product grids off general and business-only browse pages', () => {
  expect(shouldListOfferings(browse)).toBe(false);
  expect(shouldListOfferings({...browse, mode:'makers', keyword:true})).toBe(false);
  expect(shouldListOfferings({...browse, providersOnly:true, keyword:true})).toBe(false);
  expect(shouldListOfferings({...browse, articlesOnly:true, keyword:true})).toBe(false);
});

it('keeps explicit product, food gift, menu and filtered searches', () => {
  expect(shouldListOfferings({...browse, mode:'products'})).toBe(true);
  expect(shouldListOfferings({...browse, mode:'gifting'})).toBe(true);
  expect(shouldListOfferings({...browse, mode:'dining', keyword:true})).toBe(true);
  expect(shouldListOfferings({...browse, itemFilter:true})).toBe(true);
  expect(shouldListOfferings({...browse, keyword:true})).toBe(true);
});

it('escapes supplier-controlled content and rejects unsafe notification links', () => {
  const html = notificationEmail('Upload', 'New file', '<img src=x> & details');
  expect(html).toContain('&lt;img src=x&gt; &amp; details');
  expect(() => notificationEmail('Quote', 'New quote', 'Message', {label:'Open',url:'javascript:void(0)'})).toThrow();
});
