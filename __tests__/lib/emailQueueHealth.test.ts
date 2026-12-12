import {expiredAuthEmailWhere,overdueEmailWhere,expiredLeaseWhere,isExpiredAuthEmail} from '@/lib/emailQueueHealth';
const now=new Date('2026-12-09T00:00:00Z');
it('classifies reset and verification expiration at the exact lifetime boundary',()=>{
 for(const [subject,ttl] of [['Reset your password',3600_000],['Verify your account',86400_000]] as const){
  expect(isExpiredAuthEmail(subject,new Date(now.getTime()-ttl+1),now)).toBe(false);
  expect(isExpiredAuthEmail(subject,new Date(now.getTime()-ttl),now)).toBe(true);
 }
 expect(isExpiredAuthEmail('Support reply',new Date(0),now)).toBe(false);
});
it('limits cleanup to pending or expired-lease auth messages and uses distinct cutoffs',()=>{
 expect(expiredAuthEmailWhere(now)).toEqual({AND:[
  {OR:[{status:'pending'},{status:'processing',leaseUntil:{lt:now}}]},
  {OR:[{subject:'FreshPick guest quote code',createdAt:{lte:new Date(now.getTime()-600000)}},{subject:'Reset your password',createdAt:{lte:new Date(now.getTime()-3600_000)}},{subject:'Verify your account',createdAt:{lte:new Date(now.getTime()-86400_000)}}]}
 ]});
 expect(overdueEmailWhere(now)).toEqual({status:'pending',nextAttemptAt:{lte:new Date(now.getTime()-900_000)}});
 expect(expiredLeaseWhere(now)).toEqual({status:'processing',leaseUntil:{lt:now}});
});
