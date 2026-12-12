import { notificationInput, safeNotificationLink } from '@/lib/notificationInput';

it('accepts only same-origin storefront paths', () => {
  expect(safeNotificationLink('/discover')).toBe('/discover');
  expect(safeNotificationLink('/orders/123?tab=items')).toBe('/orders/123?tab=items');
  for (const value of [
    'https://freshpick.lk/discover',
    '//evil.test',
    '/\\evil.test',
    '/discover with space',
    '/%2F%2Fevil.test',
    '/discover%0A',
  ]) {
    expect(safeNotificationLink(value)).toBeNull();
  }
  expect(safeNotificationLink(42)).toBeNull();
});

it('applies defaults and trims notification copy', () => {
  const parsed = notificationInput.parse({
    title: '  Fresh drop  ',
    message: '  New arrivals today  ',
    link: '/discover',
  });
  expect(parsed).toMatchObject({
    title: 'Fresh drop',
    message: 'New arrivals today',
    type: 'info',
    targetUserId: 'all',
    link: '/discover',
  });
  expect(notificationInput.parse({ title: 'Update', message: 'Body' }).link).toBeNull();
  expect(notificationInput.parse({ title: 'Update', message: 'Body', link: '   ' }).link).toBeNull();
});

it('rejects unsafe links and malformed identifiers', () => {
  const unsafe = notificationInput.safeParse({ title: 'Update', message: 'Body', link: '//evil.test' });
  expect(unsafe.success).toBe(false);
  if (!unsafe.success) expect(unsafe.error.issues[0].message).toMatch(/FreshPick path/);
  expect(notificationInput.safeParse({ title: '', message: 'Body' }).success).toBe(false);
  expect(notificationInput.safeParse({ title: 'Update', message: 'Body', submissionId: 'not-a-uuid' }).success).toBe(false);
});
