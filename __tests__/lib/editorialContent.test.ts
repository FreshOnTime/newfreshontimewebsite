import { normalizeFeaturedImage, slugifyEditorial } from '@/lib/editorialContent';

it('builds stable slugs from editorial titles', () => {
  expect(slugifyEditorial('  FreshPick Summer   Market  ')).toBe('freshpick-summer-market');
  expect(slugifyEditorial('Café & Bakery')).toBe('caf-bakery');
  expect(slugifyEditorial('---Hello---World---')).toBe('hello-world');
  expect(slugifyEditorial('!!!')).toBe('');
});

it('rejects malformed featured image values', () => {
  for (const value of [null, undefined, 'https://cdn.example/hero.jpg', [], {}, { url: '   ' }]) {
    expect(normalizeFeaturedImage(value)).toBeUndefined();
  }
});

it('keeps a valid image and drops a blank alt instead of inventing copy', () => {
  expect(normalizeFeaturedImage({ url: '/uploads/hero.jpg', alt: '  ' })).toEqual({
    url: '/uploads/hero.jpg',
    alt: undefined,
  });
  expect(normalizeFeaturedImage({ url: '/uploads/hero.jpg', alt: 'Hero' })).toEqual({
    url: '/uploads/hero.jpg',
    alt: 'Hero',
  });
});
