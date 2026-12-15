import {localWeek,weekendWindow,weeklyIndex,monthInput} from '@/lib/weeklyDiscovery';
import {recipeDetails} from '@/lib/recipeGuide';
describe('weekly discovery',()=>{
 it('uses Colombo midnight and a Saturday–Sunday window',()=>{const w=weekendWindow(new Date('2026-12-03T12:00:00Z'));expect(w.start.toISOString()).toBe('2026-12-04T18:30:00.000Z');expect(w.end.toISOString()).toBe('2026-12-06T18:30:00.000Z');});
 it('rotates at local Monday midnight',()=>expect(localWeek(new Date('2026-12-06T18:30:00Z')).index-localWeek(new Date('2026-12-06T18:29:59Z')).index).toBe(1));
 it('bounds rotation and month inputs',()=>{expect(weeklyIndex(8,3)).toBe(2);expect(weeklyIndex(1,0)).toBe(0);expect(monthInput('13',new Date('2026-12-01T00:00Z'))).toBe(12);});
 it('reads structured recipe guides',()=>expect(recipeDetails(['Prep: 10','Cook: 20','Serves: 4','Ingredient: Rice'],'Cook rice.\n\nServe.')).toEqual({prep:10,cook:20,serves:4,ingredients:['Rice'],steps:['Cook rice.','Serve.']}));
 it('supports no-cook recipes',()=>expect(recipeDetails(['Prep: 10','Cook: 0','Serves: 2','Ingredient: Coconut'],'Mix.')?.cook).toBe(0));
 it('rejects incomplete recipes',()=>expect(recipeDetails(['Prep: 10'],'Cook.')).toBeNull());
});
