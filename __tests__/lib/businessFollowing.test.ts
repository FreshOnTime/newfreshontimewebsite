import {followMutation,followingQueries,orderFeed,type FeedEntry} from '@/lib/businessFollowing';
it('validates explicit account-scoped follow mutations',()=>{
 const input={accountId:'a',supplierId:'b',following:true};
 expect(followMutation.safeParse(input).success).toBe(true);
 expect(followMutation.safeParse({...input,userId:'other'}).success).toBe(false);
 expect(followMutation.safeParse({...input,following:'true'}).success).toBe(false);
});
it('restricts all feed sources to current-account follows and public businesses',()=>{
 const now=new Date('2026-12-01T12:00:00Z'),q=followingQueries('owner',now);
 const supplier={status:'active',applicationStatus:'approved',makerPublished:true,followers:{some:{userId:'owner'}}};
 expect(q.items).toMatchObject({published:true,moderationBlocked:false,supplier});
 expect(q.stories).toMatchObject({published:true,isDeleted:false,publishedAt:{not:null,lte:now},supplier});
 expect(q.batches).toMatchObject({soldOut:false,cutoff:{gt:now},readyAt:{gte:now},item:{published:true,moderationBlocked:false,supplier}});
});
it('sorts mixed updates deterministically without mutating source',()=>{
 const a:FeedEntry={id:'a',kind:'Product',title:'A',business:'A',href:'/makers/a/items/a',date:'2026-11-30T12:00:00.000Z'};
 const b={...a,id:'b',date:'2026-12-01T12:00:00.000Z'};
 expect(orderFeed([a,b],1)).toEqual([b]);
});
