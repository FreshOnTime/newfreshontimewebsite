import { formatMakerPrice } from './makers';

type Pack = { price: {toString(): string} | null; netGrams?: number | null };

export function perKilogram({price,netGrams}: Pack) {
  const amount = Number(price);
  if (!netGrams || !Number.isInteger(netGrams) || netGrams < 1 || netGrams > 1000000 ||
      !Number.isFinite(amount) || amount <= 0) return null;
  return amount * 1000 / netGrams;
}

export function packLabel(pack: Pack) {
  const rate = perKilogram(pack);
  if (rate === null) return null;
  return pack.netGrams + ' g · ' + (rate < 0.01 ? 'Under Rs. 0.01' : formatMakerPrice(rate)) + ' per kg';
}
