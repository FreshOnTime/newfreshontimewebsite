import { packLabel, perKilogram } from '@/lib/packPrice';
import { activePlacement, sponsoredBusinesses, sponsorshipDates } from '@/lib/sponsorship';
import { adminAction, businessAction } from '@/lib/growthPlatform';

it('compares pack rates by weight even when a smaller pack costs less',()=>{
  expect(perKilogram({price:'350',netGrams:250})).toBe(1400);
  expect(perKilogram({price:600,netGrams:500})).toBe(1200);
  expect(packLabel({price:450,netGrams:500})).toBe('500 g · LKR 900 per kg');
});
it.each([undefined,null,-10,0,1.5,1000001])('skips missing and invalid net grams %s',netGrams=>{
  expect(packLabel({price:500,netGrams})).toBeNull();
  expect(perKilogram({price:null,netGrams:500})).toBeNull();
});

const now = new Date('2026-12-21T00:00:00Z');
it('uses a half-open promotion interval and restricts the public slot',()=>{
  expect(activePlacement(now)).toEqual({sponsoredFrom:{lte:now},sponsoredUntil:{gt:now}});
  expect(sponsoredBusinesses(now)).toMatchObject({status:'active',applicationStatus:'approved',makerPublished:true});
  expect(sponsorshipDates(now.toISOString(),now)).toBeNull();
  expect(sponsorshipDates('invalid',now)).toBeNull();
  expect(sponsorshipDates(null,now)).toEqual({sponsoredFrom:null,sponsoredUntil:null});
});
it('requires admin review separately from seller permissions and plan activation',()=>{
  const action={action:'sponsor',supplierId:'business',expiresAt:'2027-01-01T00:00:00Z',notes:'Approval code'};
  expect(adminAction.safeParse(action).success).toBe(true);
  expect(adminAction.safeParse({...action,notes:' '}).success).toBe(false);
  expect(businessAction.safeParse({...action,accountId:'owner'}).success).toBe(false);
});
