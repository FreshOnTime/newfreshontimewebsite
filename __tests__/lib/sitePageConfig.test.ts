import {pageKeys,pageDefaults,validatePageConfig} from '@/lib/sitePageConfig';
import {matchGuides} from '@/lib/guideSearch';
it('validates every default page and keeps a constrained home section model',()=>{for(const key of pageKeys)expect(validatePageConfig(key,pageDefaults[key])).not.toBeNull();const home=pageDefaults.home;expect(validatePageConfig('home',{...home,sections:[...home.sections,home.sections[0]]})).toBeNull();expect(validatePageConfig('dining',{...pageDefaults.dining,sections:home.sections})).toBeNull();expect(validatePageConfig('home',{...home,sections:home.sections.slice(1)})).toBeNull();});
it('finds comparison, meal and place guides using query intent and location',()=>{const guides=[{title:'Hoppers vs string hoppers',summary:'Different breakfast dishes',category:'Comparison',aliases:['appa'],location:''},{title:'Colombo cafés',summary:'Coffee discoveries',category:'Place guide',aliases:[],location:'Colombo'}];expect(matchGuides(guides,'What are hoppers?')[0].title).toContain('Hoppers');expect(matchGuides(guides,'coffee','Colombo')).toHaveLength(1);expect(matchGuides(guides,'coffee','Kandy')).toHaveLength(0);});

it('preserves a pre-Live saved home layout when adding the Live section',()=>{const home=pageDefaults.home;const old={...home,title:'Existing headline',sections:home.sections.filter(s=>s.id!=='live')};const next=validatePageConfig('home',old);expect(next?.title).toBe('Existing headline');expect(next?.sections.find(s=>s.id==='live')?.enabled).toBe(true);});
it('adds newsletter after journal without resetting saved copy, order or visibility',()=>{
 const home=pageDefaults.home;
 const old={...home,title:'Custom homepage',sections:home.sections.filter(s=>s.id!=='newsletter'&&s.id!=='live').map(s=>s.id==='journal'?{...s,title:'Custom journal',enabled:false}:s)};
 const next=validatePageConfig('home',old);
 expect(next?.title).toBe('Custom homepage');
 expect(next?.sections.filter(s=>s.id!=='newsletter'&&s.id!=='live')).toEqual(old.sections);
 const sections=next!.sections;
 expect(sections[sections.findIndex(s=>s.id==='journal')+1]).toMatchObject({id:'newsletter',enabled:true});
 const hidden={...next!,sections:sections.map(s=>s.id==='newsletter'?{...s,enabled:false,title:'Custom newsletter'}:s)};
 expect(validatePageConfig('home',hidden)).toEqual(hidden);
});
