import {availableBatchWhere,freshItemWhere,newBusinessWhere,weekendWindow} from '@/lib/discoveryFreshness';
import {pageDefaults,validatePageConfig} from '@/lib/sitePageConfig';

describe('fresh discovery',()=>{
  const now=new Date('2026-12-01T12:00:00Z');
  it('uses Colombo Saturday and Sunday including a Sunday in progress',()=>{
    const weekend=weekendWindow(now);
    expect(weekend.start.toISOString()).toBe('2026-12-04T18:30:00.000Z');
    expect(weekend.end.toISOString()).toBe('2026-12-06T18:30:00.000Z');
    expect(weekendWindow(new Date('2026-12-06T09:00:00Z'))).toEqual(weekend);
  });
  it('only selects recent public, unrestricted items',()=>{
    expect(freshItemWhere(now)).toMatchObject({published:true,moderationBlocked:false,supplier:{status:'active',applicationStatus:'approved',makerPublished:true},firstPublishedAt:{gte:new Date('2026-11-24T12:00:00Z'),lte:now}});
  });
  it('excludes expired and sold-out batches and restricts weekend readiness',()=>{
    expect(availableBatchWhere(now,true)).toMatchObject({soldOut:false,cutoff:{gt:now},readyAt:{gte:new Date('2026-12-04T18:30:00Z'),lt:new Date('2026-12-06T18:30:00Z')},item:{published:true,moderationBlocked:false}});
    expect(availableBatchWhere(now,false).readyAt).toEqual({gte:now});
  });
  it('only selects recently added approved public businesses',()=>{
    expect(newBusinessWhere(now)).toMatchObject({applicationStatus:'approved',makerPublished:true,status:'active',createdAt:{gte:new Date('2026-11-01T12:00:00Z'),lte:now}});
  });
  it('adds sections to old CMS layouts without resetting existing content',()=>{
    const ids=['freshProducts','weekendDrops','newBusinesses'];
    const old={...pageDefaults.home,title:'My custom headline',sections:pageDefaults.home.sections.filter(s=>!ids.includes(s.id)).map(s=>s.id==='journal'?{...s,enabled:false,title:'Custom journal'}:s)};
    const upgraded=validatePageConfig('home',old)!;
    expect(upgraded.title).toBe(old.title);
    expect(upgraded.sections.filter(s=>!ids.includes(s.id))).toEqual(old.sections);
    expect(upgraded.sections.filter(s=>ids.includes(s.id))).toHaveLength(3);
    expect(validatePageConfig('home',upgraded)).toEqual(upgraded);
  });
});
