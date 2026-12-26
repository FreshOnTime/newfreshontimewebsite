import {photoCreditLabel,splitPhotoCredit} from '@/lib/photoCredit';

const licence='(https://creativecommons.org/licenses/by-sa/3.0/)';
const source='https://commons.wikimedia.org/wiki/File:Dhal-Sri_Lanka_(2).jpg';

it.each([
  `Select the number of portions. Illustrative photo: Ji-Elle, CC BY-SA 3.0 ${licence}; ${source}`,
  `Select the number of portions. Reference photo: Ji-Elle, CC BY-SA 3.0 ${licence}; source: ${source}`,
])('separates the photo credit from the description: %s', description => {
  const {text,credit}=splitPhotoCredit(description);
  expect(text).toBe('Select the number of portions.');
  expect(credit).toEqual({author:'Ji-Elle',license:'CC BY-SA 3.0',licenseUrl:'https://creativecommons.org/licenses/by-sa/3.0/',sourceUrl:source});
  expect(photoCreditLabel(credit!)).toBe('Photo: Ji-Elle · CC BY-SA 3.0');
});

it('leaves ordinary descriptions and untrusted links untouched', () => {
  for (const description of [
    'Coconut sambol, made to order.',
    `Illustrative photo: A, CC BY 4.0 (javascript:alert(1)); ${source}`,
    `Illustrative photo: A, CC BY 4.0 ${licence}; https://example.com/wiki/File:x.jpg`,
  ]) expect(splitPhotoCredit(description)).toEqual({text:description});
});
