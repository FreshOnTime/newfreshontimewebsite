import {readFileSync} from 'node:fs';
const read=(path:string)=>readFileSync(path,'utf8');
describe('Menu-first vendor storefront',()=>{
 it('promotes the ordering action above secondary utility controls without a duplicate banner',()=>{
  const profile=read('app/makers/[handle]/page.tsx');
  expect(profile).toContain('const menuFirst=items.length>0&&!venue');
  expect(profile).toContain('className="fp-order-hero-heading">');
  expect(profile).toContain('Browse products & order');
  expect(profile).toContain('Explore the menu & order');
  expect(profile.indexOf('className="fp-order-primary"')).toBeLessThan(profile.indexOf('className="fp-storefront-utility'));
  expect(profile).toContain('className="fp-menu-nav-cta"');
  expect(profile).toContain('items.length>0&&!menuFirst&&<section');
  expect(profile).toContain('WhatsApp ordering is coming soon.');
 });
 it('uses the approved charcoal and lime palette and preserves accessible mobile and print layouts',()=>{
  const css=read('app/vendor-order.css');
  expect(read('app/layout.tsx')).toContain('import "./vendor-order.css"');
  expect(css).toContain('background:#191c19;color:#f7f8f4');
  expect(css).toContain('background:#a9db76');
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
