import {nextPreferenceDates,preferenceFlags,eligibleAlert,preferenceInput} from '@/lib/discoveryAlertPreferences';
const now=new Date('2026-12-01T12:00:00Z'),before=new Date('2026-11-29T12:00:00Z');
it('defaults to opt-out and preserves existing opt-in dates',()=>{
 expect(preferenceFlags(null)).toEqual({products:false,articles:false,batches:false,digest:false});
 expect(nextPreferenceDates({products:true,articles:true,batches:false,digest:false},{productsSince:before,articlesSince:null,batchesSince:before},now)).toEqual({productsSince:before,articlesSince:now,batchesSince:null,digestSince:null});
});
it('excludes updates from before consent, follow or seven-day window',()=>{
 expect(eligibleAlert(now,before,before,now)).toBe(true);
 expect(eligibleAlert(before,now,before,now)).toBe(false);
 expect(eligibleAlert(before,before,now,now)).toBe(false);
 expect(eligibleAlert(now,null,before,now)).toBe(false);
 expect(eligibleAlert(now,before,undefined,now)).toBe(false);
 expect(eligibleAlert(new Date('2026-11-01'),new Date('2026-10-01'),new Date('2026-10-01'),now)).toBe(false);
});
it('validates strict account-scoped preferences',()=>{
 expect(preferenceInput.safeParse({accountId:'a',preferences:{products:true,articles:false,batches:true}}).success).toBe(true);
 expect(preferenceInput.safeParse({accountId:'a',preferences:{products:'true',articles:false,batches:true}}).success).toBe(false);
});
