import {areaOptions, filterAreas} from '@/lib/areaOptions';

it('returns every town for empty text', () => expect(filterAreas('  ')).toEqual(areaOptions));
it('matches case-insensitively with prefix matches first', () => {
  expect(filterAreas('MA').slice(0, 2)).toEqual(['Matara', 'Maharagama']);
  expect(filterAreas('ma')[0]).toBe('Matara');
});
it('finds substring matches and returns nothing for unknown towns', () => {
  expect(filterAreas('lavinia')).toEqual(['Mount Lavinia']);
  expect(filterAreas('zzz')).toEqual([]);
});
