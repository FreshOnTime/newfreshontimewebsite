import {welcomeSuppressed,welcomeUntil,DISMISS_DAYS,REQUEST_DAYS} from '@/lib/newsletterWelcome';
describe('newsletter welcome frequency',()=>{
 const now=1000000000;
 it('allows a first visit',()=>expect(welcomeSuppressed(null,now)).toBe(false));
 it('suppresses a dismissed invitation for fourteen days',()=>{const until=welcomeUntil(DISMISS_DAYS,now);expect(welcomeSuppressed(until,now+13*86400000)).toBe(true);expect(welcomeSuppressed(until,now+14*86400000)).toBe(false);});
 it('suppresses a confirmation request for 180 days',()=>expect(welcomeSuppressed(welcomeUntil(REQUEST_DAYS,now),now+179*86400000)).toBe(true));
 it('ignores corrupt storage',()=>expect(welcomeSuppressed('invalid',now)).toBe(false));
});
