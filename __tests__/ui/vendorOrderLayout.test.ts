import {readFileSync} from 'node:fs';
const read=(path:string)=>readFileSync(path,'utf8');
describe('Menu-first vendor storefront',()=>{
 it('promotes the ordering action above secondary utility controls without a duplicate banner',()=>{
  const profile=read('app/makers/[handle]/page.tsx');
  expect(profile).toContain('const menuFirst=items.length>0&&!venue');
  expect(profile).toContain('className="fp-order-hero-actions');
  expect(profile).toContain('Browse products & order');
  expect(profile).toContain('View menu & order');
  expect(profile.indexOf('className="fp-order-primary"')).toBeLessThan(profile.indexOf('<SavePick'));
  expect(profile).not.toContain('className="fp-menu-nav-cta"');
  expect(profile).not.toContain('items.length>0&&!menuFirst&&<section');
  expect(profile).not.toContain('<FollowBusiness');
  // The redesigned hero offers one share control beside save.
  expect(profile.match(/<ShareDiscovery /g)).toHaveLength(1);
  expect(profile).toContain('<ShareDiscovery compact');
  expect(profile.match(/<SavePick /g)).toHaveLength(1);
 });
 it('uses the approved charcoal and light green palette and preserves accessible mobile and print layouts',()=>{
  const css=read('app/vendor-order.css');
  expect(read('app/layout.tsx')).toContain('import "./vendor-order.css"');
  expect(css).toContain('background:var(--c-charcoal);color:#fff');
  expect(css).toContain('background:var(--c-leaf)');
  expect(css).toContain('min-height:64px');
  expect(css).toContain('focus-visible');
  expect(css).toContain('@media(max-width:767px)');
  expect(css).toContain('@media print');
 });
 it('keeps quantity bounds, order summary and the real WhatsApp destination guard',()=>{
  const order=read('components/makers/VendorMenuOrder.tsx');
  expect(order).toContain('Math.min(999,Math.max(0,');
  expect(order).toContain('orderWhatsAppHref(phone,message)');
  expect(order).toContain('aria-label="Your order"');
  expect(order).toContain('type="button" disabled className="fp-order-disabled');
  expect(order).toContain('Ordering coming soon.');
  expect(read('app/makers/[handle]/menu/page.tsx')).toContain('fp-order-menu-header');
 });
});
