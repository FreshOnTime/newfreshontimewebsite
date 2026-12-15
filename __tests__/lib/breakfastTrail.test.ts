import {breakfastStops,breakfastStopHref,breakfastProgress,breakfastShareText,isBreakfastStopHref,breakfastDirections} from '@/lib/breakfastTrail';
import {savedPick} from '@/lib/savedDiscovery';
import {readPassport,passportHref} from '@/lib/foodPassport';
test('three distinct editorial stops have exact permitted public links',()=>{
 expect(breakfastStops).toHaveLength(3);
 expect(new Set(breakfastStops.map(s=>s.id)).size).toBe(3);
 for(const s of breakfastStops){const href=breakfastStopHref(s.id);expect(isBreakfastStopHref(href)).toBe(true);expect(passportHref(href)).toBe(true);expect(savedPick.safeParse({href,title:s.name,kind:'Breakfast trail stop'}).success).toBe(true);expect(new URL(breakfastDirections(s)).protocol).toBe('https:');}
 expect(isBreakfastStopHref(breakfastStopHref('unknown'))).toBe(false);
 expect(passportHref(breakfastStopHref('unknown'))).toBe(false);
 expect(savedPick.safeParse({href:breakfastStopHref('unknown'),title:'x',kind:'x'}).success).toBe(false);
});
test('passport progress counts each stop once and shares only opt-in progress',()=>{
 const entry={href:breakfastStopHref(breakfastStops[0].id),title:'Breakfast',date:'2026-12-03T00:00:00Z'};
 expect(readPassport(JSON.stringify([entry,entry]))).toHaveLength(1);
 expect(breakfastProgress([entry,entry])).toBe(1);
 expect(breakfastShareText(2,false)).toBeUndefined();
 expect(breakfastShareText(2,true)).toContain('2 of 3');
});
