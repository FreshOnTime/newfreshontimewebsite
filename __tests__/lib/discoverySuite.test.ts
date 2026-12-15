import {readFileSync} from 'node:fs';
import {publicMapLocationSchema,validPublicCoordinates} from '@/lib/publicMapLocation';
import {passportHref,passportKind,readPassport} from '@/lib/foodPassport';
import {newsletterBlockSchema} from '@/lib/newsletterEditorial';
import {isPublicSitemapPath} from '@/lib/sitemapPaths';
import {makerDestinations} from '@/lib/makerDestinations';
it('requires explicit consent and complete Sri Lanka map coordinates, or a null removal',()=>{
 expect(publicMapLocationSchema.safeParse({latitude:6.9,longitude:79.9,consent:true}).success).toBe(true);
 expect(publicMapLocationSchema.safeParse(null).success).toBe(true);
 for(const value of [{latitude:6.9,longitude:79.9},{latitude:6.9,longitude:null,consent:true},{latitude:50,longitude:79.9,consent:true},{latitude:6.9,longitude:79.9,consent:false}])expect(publicMapLocationSchema.safeParse(value).success).toBe(false);
 expect(validPublicCoordinates(null,79.9)).toBe(false);
 expect(validPublicCoordinates(6.9,79.9)).toBe(true);
});
it('preserves old passport entries, accepts dish notes and rejects invalid or external entries',()=>{
 const old={href:'/makers/test-shop',title:'Test shop',date:'2026-12-01T00:00:00Z'};
 const dish={href:'/food-atlas/pittu',title:'Pittu',date:old.date,note:'a'.repeat(400)};
 const rows=readPassport(JSON.stringify([old,dish,old,{...old,href:'https://example.com'},{...dish,date:'invalid'}]));
 expect(rows).toHaveLength(2);
 expect(rows[0]).toEqual(old);
 expect(rows[1].note).toHaveLength(300);
 expect(passportKind(dish.href)).toBe('Dish');
 expect(passportKind('/makers/test/items/cake')).toBe('Product');
 expect(passportHref('//example.com')).toBe(false);
});
it('accepts new public newsletter routes but excludes private following and passport routes',()=>{
 for(const href of ['/food-feed','/food-map','/drops','/live','/fresh'])expect(newsletterBlockSchema.safeParse({heading:'Discover',body:'',href,label:'Read'}).success).toBe(true);
 for(const href of ['/following','/food-passport','https://example.com'])expect(newsletterBlockSchema.safeParse({heading:'Discover',body:'',href,label:'Read'}).success).toBe(false);
 for(const path of ['/food-feed','/ask-freshpick','/discover']){expect(isPublicSitemapPath(path)).toBe(true);expect(makerDestinations.some(([href])=>href===path)).toBe(true);}
 expect(isPublicSitemapPath('/food-passport')).toBe(false);
 expect(isPublicSitemapPath('/food-map')).toBe(false);
 expect(isPublicSitemapPath('/food-map/colombo-breakfast-trail')).toBe(false);
});
it('keeps drop filters inside the database query, feed moderation, and the newsletter approval flow',()=>{
 const read=(path:string)=>readFileSync(path,'utf8');
 expect(read('lib/freshDiscoveryQueries.ts')).toContain('AND:[availableBatchWhere(now,weekendOnly)');
 expect(read('lib/publicFoodFeed.ts')).toContain('moderationBlocked:false');
 expect(read('lib/publicFoodFeed.ts')).toContain('availableBatchWhere(now)');
 expect(read('app/api/admin/newsletter/editions/route.ts')).toContain('confirmed:z.literal(true)');
 expect(read('app/api/admin/newsletter/editions/route.ts')).toContain('uniqueCandidates');
});
