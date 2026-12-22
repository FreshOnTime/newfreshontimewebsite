import { readFileSync } from 'node:fs';
import { MARKET_NAVIGATION } from '@/lib/navigation';
import nextConfig from '@/next.config';

it('opens discovery and maker publishing from the homepage', () => {
  const html = readFileSync('app/page.tsx', 'utf8');
  expect(readFileSync('components/discovery/ExploreSearch.tsx','utf8')).toContain('action="/discover"');
  expect(html).toContain('href="/for-businesses"');
  expect(html).toContain('where: { ...publicMakerWhere, businessType: { in: selectableBusinessTypes } }');
  expect(readFileSync('components/discovery/HomeCover.tsx','utf8')).toContain('<QuickDiscoveryLinks/>');
  expect(html).not.toContain('<FreshProductShelf');
  expect(html.match(/<BusinessCard /g)).toHaveLength(1);
  expect(html).toContain('<StartHere/>');
  const journeys=readFileSync('components/discovery/StartHere.tsx','utf8');
  for(const href of ['/discover','/food-feed','/ask-freshpick','/drops','/live','/food-atlas','/guides','/stories','/newsletter'])expect(journeys).toContain(href);
  expect(journeys).not.toContain("'/food-map'");
  expect(MARKET_NAVIGATION.map(link => link.href)).toEqual(['/discover','/eat-drink','/food-feed','/makers','/stories']);
});

it('maps previous public commerce and procurement links to maker workflows', async () => {
  const redirects = await nextConfig.redirects!();
  for (const [source,destination] of [['/products/:path*','/makers'],['/checkout','/makers'],['/b2b','/join'],['/supply','/join']]) {
    expect(redirects).toContainEqual(expect.objectContaining({source,destination}));
  }
  expect(redirects.some(rule => rule.source === '/orders/:path*' || rule.source === '/discover')).toBe(false);
});

it('styles homepage category images as rounded squares, not circles', () => {
  const css = readFileSync('components/discovery/HomeCover.module.css', 'utf8');
  const rules = css.match(/\.categoryGrid img \{[^}]*\}/g) ?? [];
  expect(rules.length).toBeGreaterThan(0);
  for (const rule of rules) expect(rule).not.toContain('border-radius:50%');
  expect(css).toMatch(/\.categoryGrid img \{ border-radius:22px;/);
  expect(css).toContain('prefers-reduced-motion:reduce');
});
