import {homeDiscoverySections} from '@/lib/homeDiscoverySections';
import {pageDefaults} from '@/lib/sitePageConfig';
it('surfaces dining and independent food brands ahead of optional experiences without changing CMS flags',()=>{
 const source=pageDefaults.home.sections.map(s=>({...s,enabled:s.id!=='profiles'}));
 const result=homeDiscoverySections(source);
 expect(result.primary.map(s=>s.id)).toEqual(['dining','brands','paths']);
 expect(result.secondary).toEqual(source.filter(s=>s.enabled&&!['dining','profiles','brands','paths'].includes(s.id)));
 expect(source.find(s=>s.id==='profiles')?.enabled).toBe(false);
 expect(result.primary.length+result.secondary.length).toBe(source.filter(s=>s.enabled).length);
});
