import {compareHampers,evaluateHamper,parseHamperFilters,sriLankaDate,type HamperOffer} from '@/lib/hamperComparison';
import {christmasHamperOffers} from '@/data/christmasHamperOffers';

const now=new Date('2026-12-03T06:00:00Z');
const filters=parseHamperFilters({budget:'5000',area:' Colombo ',neededBy:'2026-12-04'},sriLankaDate(now));
const offer:HamperOffer={id:'fixture',seller:'Test only',name:'Fixture hamper',contents:['Test contents'],priceLkr:4500,priceKind:'exact',evidence:'seller-confirmed',sourceUrl:'https://example.invalid/source',enquiryUrl:'mailto:test@example.invalid',checkedOn:'2026-12-03',validUntil:'2026-12-24',availability:'available',pickupAreas:null,delivery:[{area:'Colombo',feeLkr:500,deliveryBy:'2026-12-04',orderCutoff:'2026-12-03T17:00+05:30',leadTime:'One day'}]};
const delivery=offer.delivery![0];
it('matches exact delivered total at the budget boundary and explains it',()=>{
 const result=evaluateHamper(offer,filters,now);
 expect(result.status).toBe('match');expect(result.totalLkr).toBe(5000);expect(result.reasons.join(' ')).toContain('Colombo');expect(result.offer.enquiryUrl).toBe(offer.enquiryUrl);
 expect(evaluateHamper({...offer,evidence:'published-by-seller'},filters,now).status).toBe('match');
});
it('does not match over-budget delivery, other areas or later delivery dates',()=>{
 expect(evaluateHamper({...offer,delivery:[{...delivery,feeLkr:501}]},filters,now).status).toBe('excluded');
 expect(evaluateHamper(offer,{...filters,area:'Galle'},now).status).toBe('excluded');
 expect(evaluateHamper({...offer,delivery:[{...delivery,deliveryBy:'2026-12-05'}]},filters,now).status).toBe('excluded');
});
it('keeps unknown fee, area, date, cutoff, expiry, availability and starting prices out of matches',()=>{
 for(const partial of [{delivery:null},{delivery:[{...delivery,feeLkr:null}]},{delivery:[{...delivery,deliveryBy:null}]},{delivery:[{...delivery,orderCutoff:null}]},{validUntil:null},{availability:'unknown' as const},{priceKind:'starting' as const}]){
  expect(evaluateHamper({...offer,...partial},filters,now).status).toBe('unconfirmed');
 }
 expect(evaluateHamper(offer,{...filters,neededBy:''},now).status).toBe('unconfirmed');
});
it('excludes expired, stale, future checked, unavailable and cutoff-passed offers',()=>{
 for(const partial of [{validUntil:'2026-12-02'},{checkedOn:'2026-11-25'},{checkedOn:'2026-12-04'},{availability:'unavailable' as const},{delivery:[{...delivery,orderCutoff:'2026-12-03T11:29+05:30'}]}]){
  expect(evaluateHamper({...offer,...partial},filters,now).status).toBe('excluded');
 }
});
it('uses Colombo midnight and rejects invalid and past filter dates',()=>{
 expect(sriLankaDate(new Date('2026-12-03T18:29:59Z'))).toBe('2026-12-03');
 expect(sriLankaDate(new Date('2026-12-03T18:30:00Z'))).toBe('2026-12-04');
 for(const params of [{neededBy:'2026-02-30'},{neededBy:'2026-12-02'},{budget:'-1'},{area:['Colombo','Galle']}])expect(parseHamperFilters(params,'2026-12-03').invalid).toBe(true);
});
it('handles empty results without adding fixtures to production data',()=>{
 expect(compareHampers([],filters,now)).toEqual({matches:[],unconfirmed:[]});
 const results=compareHampers(christmasHamperOffers,filters,now);
 expect(results.matches.every(r=>r.status==='match')).toBe(true);
 const lead=christmasHamperOffers.find(o=>o.id==='gifts-sri-lanka-custom-food-2026');
 if(lead?.checkedOn==='2026-12-03'&&lead.priceKind==='starting')expect(evaluateHamper(lead,filters,now).status).not.toBe('match');
 expect(christmasHamperOffers.every(o=>!o.sourceUrl.includes('example.invalid'))).toBe(true);
});
