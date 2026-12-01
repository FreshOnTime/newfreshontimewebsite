import {customerAction,businessAction,adminAction,eventInput,effectiveTier,tradeLimit,validNeededBy,requestTransition} from '@/lib/growthPlatform';
it('rejects unbounded, unscoped and malformed input',()=>{
 expect(eventInput.safeParse({supplierId:'s',kind:'item_view',session:'e8d77637-5531-4d62-b028-80252ee04fd0'}).success).toBe(false);
 expect(customerAction.safeParse({action:'close',accountId:'a',requestId:'r',userId:'other'}).success).toBe(false);
 expect(businessAction.safeParse({action:'quote',accountId:'a',requestId:'r',amount:-1,terms:'test'}).success).toBe(false);
 expect(adminAction.safeParse({action:'plan',supplierId:'s',tier:'enterprise',expiresAt:null,notes:'test'}).success).toBe(false);
});
it('expires manual entitlements and bounds trade listing count',()=>{
 const now=new Date('2026-12-01T00:00:00Z');
 expect(effectiveTier({tier:'trade',expiresAt:new Date('2026-11-01')},now)).toBe('free');
 expect(effectiveTier({tier:'growth',expiresAt:new Date('2027-01-01')},now)).toBe('growth');
 expect(tradeLimit('free')).toBe(3);expect(tradeLimit('trade')).toBe(100);
});
it('checks future request dates and quote lifecycle',()=>{
 const now=new Date('2026-12-01T00:00:00Z');
 expect(validNeededBy('2026-11-01T00:00:00Z',now)).toBe(false);
 expect(validNeededBy('2026-12-02T00:00:00Z',now)).toBe(true);
 expect(requestTransition('selected','quote')).toBe(false);expect(requestTransition('quoted','select')).toBe(true);
});
