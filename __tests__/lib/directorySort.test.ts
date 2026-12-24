import { directorySort, resultSummary } from '@/lib/directorySort';
import { failedBeforeHydration } from '@/lib/imageFallback';

it('accepts only known sort orders', () => {
  expect(directorySort('price-low')).toBe('price-low');
  for (const value of [undefined, '', 'PRICE-LOW', ['newest'], 'constructor']) expect(directorySort(value)).toBeUndefined();
});

it('summarises real totals and never invents a zero for an unavailable count', () => {
  expect(resultSummary(1, 2)).toBe('1 business · 2 products');
  expect(resultSummary(1200)).toBe('1,200 businesses');
  expect(resultSummary(undefined, 0)).toBe('0 products');
  expect(resultSummary()).toBe('Browse results');
});

it('detects images that failed before hydration but not ones still loading', () => {
  const image = (complete: boolean, naturalWidth: number) => ({ complete, naturalWidth }) as HTMLImageElement;
  expect(failedBeforeHydration(image(true, 0))).toBe(true);
  expect(failedBeforeHydration(image(false, 0))).toBe(false);
  expect(failedBeforeHydration(image(true, 640))).toBe(false);
  expect(failedBeforeHydration(null)).toBe(false);
});
