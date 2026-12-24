export const directorySorts = ['name', 'newest', 'price-low', 'price-high'] as const;
export type DirectorySort = (typeof directorySorts)[number];
export const directorySortLabels: Record<DirectorySort, string> = {
  name: 'Name, A to Z',
  newest: 'Recently added',
  'price-low': 'Product price, low to high',
  'price-high': 'Product price, high to low',
};
/** Unknown, repeated or missing values fall back to the default order. */
export function directorySort(value: unknown): DirectorySort | undefined {
  return directorySorts.find(sort => sort === value);
}
const count = (value: number, one: string, many: string) => value.toLocaleString('en-LK') + ' ' + (value === 1 ? one : many);
/** Real totals only. An unavailable count is omitted, never shown as zero. */
export function resultSummary(businesses?: number, items?: number) {
  const parts = [
    ...(businesses === undefined ? [] : [count(businesses, 'business', 'businesses')]),
    ...(items === undefined ? [] : [count(items, 'product', 'products')]),
  ];
  return parts.join(' · ') || 'Browse results';
}
