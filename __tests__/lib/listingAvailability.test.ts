import { availabilityChange, availabilityLabel } from '@/lib/listingAvailability';

const stamp = new Date('2026-12-18T19:00:00Z');
const end = stamp.getTime() + 7 * 86400000;

it('dates explicit confirmations in Sri Lanka and expires after seven days', () => {
  expect(availabilityLabel(stamp.toISOString(), end - 1)).toBe('Seller confirmed availability on 19 Dec 2026');
  expect(availabilityLabel(stamp, end)).toBe('Confirm availability with seller');
});

it.each([null, undefined, 'bad', '2030-01-01'])('avoids stock claims without a current confirmation', value => {
  expect(availabilityLabel(value, end)).toBe('Confirm availability with seller');
});

it('only changes the timestamp when the seller asks', () => {
  expect(availabilityChange()).toEqual({});
  expect(availabilityChange('confirm', stamp)).toEqual({availabilityConfirmedAt: stamp});
  expect(availabilityChange('clear')).toEqual({availabilityConfirmedAt: null});
});
