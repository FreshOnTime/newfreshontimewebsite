import { classifySource, excludeTraffic } from '../../lib/discoveryAttribution';
import { eventInput } from '../../lib/growthPlatform';

const landing = new URL('https://freshpick.lk/discover');
test('classifies entry traffic without exposing URLs or search text', () => {
  expect(classifySource(landing, 'https://www.google.lk/search?q=tea')).toBe('Google organic');
  expect(classifySource(landing, 'https://google.com.example.org')).toBe('Other referral');
  expect(classifySource(landing, 'https://l.instagram.com')).toBe('Instagram');
  expect(classifySource(landing, 'https://freshpick.lk/')).toBe('Direct / unknown');
  expect(classifySource(landing, '')).toBe('Direct / unknown');
  expect(classifySource(new URL('?utm_source=private', landing), '')).toBe('Campaign');
  expect(classifySource(new URL('?gclid=ad', landing), 'https://www.google.com')).toBe('Paid');
});
test('filters automated visits, admins and only the linked owner’s own business', () => {
  expect(excludeTraffic('Googlebot/2.1', null)).toBe(true);
  expect(excludeTraffic('Mozilla', {role:'admin'})).toBe(true);
  expect(excludeTraffic('Mozilla', {role:'customer',secondaryRoles:['admin']})).toBe(true);
  const owner = {role:'supplier',supplierId:'a'};
  expect(excludeTraffic('Mozilla', owner, 'a')).toBe(true);
  expect(excludeTraffic('Mozilla', owner, 'b')).toBe(false);
  expect(excludeTraffic('Mozilla', null)).toBe(false);
});
test('supports legacy clients and rejects arbitrary source values', () => {
  const event = {supplierId:'shop',kind:'profile_view',session:'5d86c17d-bc33-4991-9ac1-646205715875'};
  expect(eventInput.safeParse(event).success).toBe(true);
  expect(eventInput.safeParse({...event,source:'Google organic',visitor:event.session}).success).toBe(true);
  expect(eventInput.safeParse({...event,source:'https://private.example/path'}).success).toBe(false);
  expect(eventInput.safeParse({...event,visitor:'email@example.org'}).success).toBe(false);
});
