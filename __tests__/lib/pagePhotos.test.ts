import { existsSync } from 'fs';
import { dishPhoto, guidePhoto, pagePhotos, traditionPhoto } from '@/lib/pagePhotos';

it('gives every page its own photograph, and every photograph exists', () => {
  const photos = Object.values(pagePhotos);
  expect(new Set(photos).size).toBe(photos.length);
  for (const photo of photos) expect(existsSync('public' + photo)).toBe(true);
});

it('only shows a dish picture where the picture is of that dish', () => {
  expect(existsSync('public' + dishPhoto('kottu')!.src)).toBe(true);
  expect(dishPhoto('lamprais')).toBeUndefined();
  expect(guidePhoto('aluwa-vs-kalu-dodol')?.src).toBe('/images/editorial/sweet-plate.webp');
  expect(guidePhoto('pittu-vs-pol-roti')).toBeUndefined();
  expect(traditionPhoto('vesak-dansal')).toBeUndefined();
});
