import { dailySessionKey } from '@/lib/contactSessions';
import { languageOf, translate } from '@/lib/discoveryLanguage';
import { foodPreferenceInput, recommendationWhere } from '@/lib/foodPreferences';
import { businessAction, effectiveTier, tradeLimit } from '@/lib/growthPlatform';

it('stores unique food interests and limits recommendations to eligible local listings', () => {
  const preferences = foodPreferenceInput.parse({town:' Kandy ',kinds:['Bakery','Bakery']});
  expect(preferences).toEqual({town:'Kandy',kinds:['Bakery']});
  expect(recommendationWhere(preferences)).toMatchObject({
    published:true, moderationBlocked:false, kind:{in:['Bakery']},
    supplier:{status:'active',applicationStatus:'approved',makerPublished:true,makerTown:{contains:'Kandy',mode:'insensitive'}},
  });
  for (const town of ['මහනුවර', 'கண்டி']) {
    expect(recommendationWhere({town,kinds:[]} ).supplier).toMatchObject({makerTown:{contains:'Kandy'}});
  }
  expect(foodPreferenceInput.safeParse({town:'%',kinds:[]}).success).toBe(false);
  expect(foodPreferenceInput.safeParse({town:'',kinds:['Other']}).success).toBe(false);
  expect(recommendationWhere({town:'',kinds:[]}).supplier).not.toHaveProperty('makerTown');
});

it('keeps seller names intact and falls back to English for unknown languages',()=>{
  expect(languageOf('constructor')).toBe('en');
  expect(translate('ta','Search')).toBe('தேடுக');
  expect(translate('si','Search')).toBe('සොයන්න');
  expect(translate('ta','Kandy Bakery')).toBe('Kandy Bakery');
});

it('groups contact events only for the same seller, tab and day',()=>{
  const hash=dailySessionKey('tab','seller','2026-12-01');
  expect(dailySessionKey('tab','seller','2026-12-01')).toBe(hash);
  expect(dailySessionKey('tab','other','2026-12-01')).not.toBe(hash);
  expect(dailySessionKey('tab','seller','2026-12-02')).not.toBe(hash);
  expect(dailySessionKey('other','seller','2026-12-01')).not.toBe(hash);
});

it('keeps trial requests separate from entitlements and reverts limits at expiry',()=>{
  const request={accountId:'user',action:'trial',tier:'trade'};
  expect(businessAction.safeParse(request).success).toBe(true);
  expect(businessAction.safeParse({...request,supplierId:'other'}).success).toBe(false);
  const expiresAt=new Date('2027-02-10T00:00:00Z');
  expect(tradeLimit(effectiveTier({tier:'trade',expiresAt},expiresAt))).toBe(3);
});
