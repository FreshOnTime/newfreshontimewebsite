import {customerAction,businessAction,adminAction,activeRequestWhere,displayRequestStatus,quoteSelectionWhere} from '@/lib/growthPlatform';
const now=new Date('2026-12-01T12:00:00Z'),version='2026-12-01T11:00:00.000Z';
it('requires the displayed price, terms and version to select a quote',()=>{
 const base={action:'select',accountId:'buyer',requestId:'r'};
 expect(customerAction.safeParse(base).success).toBe(false);
 expect(customerAction.safeParse({...base,version,amount:1000,terms:'Pickup'}).success).toBe(true);
 expect(quoteSelectionWhere('buyer',{requestId:'r',version,amount:1000,terms:'Pickup'},now)).toEqual({id:'r',userId:'buyer',status:'quoted',neededBy:{gt:now},updatedAt:new Date(version),quoteAmount:1000,quoteTerms:'Pickup'});
});
it('requires concurrency tokens for supplier and administrator changes',()=>{
 expect(businessAction.safeParse({action:'quote',accountId:'supplier',requestId:'r',amount:100,terms:'Pickup'}).success).toBe(false);
 expect(adminAction.safeParse({action:'claim',id:'c',decision:'verified',notes:'checked',confirmed:true}).success).toBe(false);
});
it('excludes expired requests while preserving terminal states',()=>{
 expect(activeRequestWhere(now)).toEqual({status:{in:['open','quoted']},neededBy:{gt:now}});
 expect(displayRequestStatus('quoted','2026-11-30T00:00:00Z',now)).toBe('expired');
 expect(displayRequestStatus('selected','2026-11-30T00:00:00Z',now)).toBe('selected');
});
