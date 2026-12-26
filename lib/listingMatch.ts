// Decides whether two records describe the same business, by name and area.

function plain(value: string | null | undefined) {
  return (value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

export function nameKey(name: string) {
  return plain(name).replace(/&/g, 'and').replace(/[^\p{L}\p{N}]+/gu, '').replace(/^the(?=.{3})/, '');
}

/** "Colombo 07" and "Colombo 7" are the same area. */
export function areaKey(area: string | null | undefined) {
  return plain(area).replace(/\b0+(?=\d)/g, '').replace(/[^\p{L}\p{N}]+/gu, '');
}

/** A missing area, or a city without its district number, does not contradict a more exact one. */
export function sameArea(a: string | null | undefined, b: string | null | undefined) {
  const x = areaKey(a), y = areaKey(b);
  if (!x || !y || x === y) return true;
  const [short, long] = x.length < y.length ? [x, y] : [y, x];
  return long.startsWith(short) && /^\d+$/.test(long.slice(short.length)) && !/\d/.test(short);
}

export function sameBusiness(a: { name: string; area?: string | null; aliases?: readonly string[] }, b: { name: string; area?: string | null }) {
  const names = [a.name, ...(a.aliases ?? [])].map(nameKey);
  return names.includes(nameKey(b.name)) && sameArea(a.area, b.area);
}
