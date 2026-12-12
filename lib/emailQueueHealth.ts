import type { Prisma } from '@prisma/client';
// These windows match the legacy authentication token lifetimes.
export const authEmailLifetimes = {'FreshPick guest quote code':600000,'Reset your password':3600_000,'Verify your account':24*3600_000} as const;
export function expiredAuthEmailWhere(now:Date):Prisma.EmailOutboxWhereInput {
 return {AND:[
  {OR:[{status:'pending'},{status:'processing',leaseUntil:{lt:now}}]},
  {OR:Object.entries(authEmailLifetimes).map(([subject,ttl])=>({subject,createdAt:{lte:new Date(now.getTime()-ttl)}}))}
 ]};
}
export function overdueEmailWhere(now:Date):Prisma.EmailOutboxWhereInput {
 return {status:'pending',nextAttemptAt:{lte:new Date(now.getTime()-15*60_000)}};
}
export function expiredLeaseWhere(now:Date):Prisma.EmailOutboxWhereInput {
 return {status:'processing',leaseUntil:{lt:now}};
}
export function isExpiredAuthEmail(subject:string,createdAt:Date,now:Date):boolean {
 const ttl=authEmailLifetimes[subject as keyof typeof authEmailLifetimes];
 return typeof ttl==='number'&&now.getTime()-new Date(createdAt).getTime()>=ttl;
}
