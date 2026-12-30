import { existsSync } from 'fs';
import { artCategories, artPhotoCounts, listingArt, spreadPhotos } from '@/lib/listingArt';

it('has a file for every listing photograph', () => {
  for (const category of artCategories) for (let i = 1; i <= artPhotoCounts[category]; i++)
    expect(existsSync(`public/images/listings/${category}-${i}.webp`)).toBe(true);
});

it('gives a listing the same photograph each time', () => {
  expect(listingArt('a-cafe', 'coffee')).toEqual(listingArt('a-cafe', 'coffee'));
  expect(listingArt('a-cafe', 'coffee').photo).toMatch(/^\/images\/listings\/coffee-\d\.webp$/);
});

it('shows every photograph in a category before one comes back', () => {
  const cafes = Array.from({ length: artPhotoCounts.coffee * 2 }, (_, i) => ({ id: 'cafe-' + i, art: 'coffee' as const }));
  const photos = spreadPhotos(cafes);
  expect(new Set(photos.slice(0, artPhotoCounts.coffee)).size).toBe(artPhotoCounts.coffee);
  expect(new Set(photos.slice(artPhotoCounts.coffee)).size).toBe(artPhotoCounts.coffee);
});

it('leaves a business that has its own cover alone', () => {
  expect(spreadPhotos([{ id: 'a', art: 'coffee', cover: '/own.jpg' }])).toEqual([undefined]);
});
