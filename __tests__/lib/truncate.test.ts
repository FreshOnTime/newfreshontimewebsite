import truncate from '@/lib/truncate';

it('returns empty or untouched input for empty strings and non-positive lengths', () => {
  expect(truncate('', 10)).toBe('');
  expect(truncate('  fresh  ', 0)).toBe('  fresh  ');
  expect(truncate(123 as unknown as string, 2)).toBe('123');
});

it('leaves strings within the limit trimmed but otherwise intact', () => {
  expect(truncate('  FreshPick  ', 9)).toBe('FreshPick');
  expect(truncate('FreshPick', 9)).toBe('FreshPick');
});

it('cuts at the last newline inside the limit unless newline cutting is disabled', () => {
  expect(truncate('First line\nSecond line', 12)).toBe('First line...');
  expect(truncate('First line\nSecond line', 12, false)).toBe('First line\nS...');
  expect(truncate('FreshPick market', 9)).toBe('FreshPick...');
});
