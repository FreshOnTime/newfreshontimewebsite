import { existsSync } from 'node:fs';
import { suggestionsFor } from '@/lib/businessOnboarding';
import { selectableBusinessTypes } from '@/lib/businessTypes';
import { foodSpecialties } from '@/lib/businessSpecialties';
import { foodKinds } from '@/lib/makers';
import {foodDepartments,getDepartment,departmentPath,nationwideArea} from '@/lib/foodDepartments';
import {directoryMetadata} from '@/lib/seo';
it('treats Sri Lanka as the nationwide default without losing specific towns',()=>{
 expect(nationwideArea('Sri Lanka')).toBe('');
 expect(nationwideArea(' ALL OF SRI LANKA ')).toBe('');
 expect(nationwideArea(' Kandy ')).toBe('Kandy');
 expect(nationwideArea(['Colombo'])).toBe('');
 expect(directoryMetadata('/discover','Discover','Food',{area:'Sri Lanka'}).robots).toBeUndefined();
 expect(directoryMetadata('/discover','Discover','Food',{area:'Kandy'}).robots).toMatchObject({index:false});
});
it('defines unique dedicated department routes and explicit business filters',()=>{
 expect(new Set(foodDepartments.map(d=>departmentPath(d.slug))).size).toBe(foodDepartments.length);
 expect(foodDepartments.map(d=>d.slug)).toEqual(['places','coffee-cafes','restaurants','bakeries','caterers','produce','food-brands','makers','groceries','farms','mobile-food']);
 for(const slug of ['home-living','fashion','beauty-wellness','lifestyle-brand','gift-business','retailer','experience']) expect(getDepartment(slug)).toBeUndefined();
 expect(getDepartment('groceries')).toMatchObject({type:'grocery'});
 expect(getDepartment('farms')).toMatchObject({type:'farm'});
 expect(getDepartment('mobile-food')).toMatchObject({type:'mobile_food'});
 expect(getDepartment('coffee-cafes')).toMatchObject({type:'cafe',mode:'dining'});
 expect(getDepartment('produce')).toMatchObject({kind:'Produce'});
 expect(getDepartment('food-gifts')).toBeUndefined();
 expect(getDepartment('unknown')).toBeUndefined();
});

it('uses real local category images and a food truck placeholder for mobile vendors',()=>{
 for(const department of foodDepartments){
   expect(department.image).toMatch(/^\/images\/editorial\/.+\.webp$/);
   expect(existsSync('public'+department.image)).toBe(true);
 }
 expect(getDepartment('mobile-food')?.image).toBe('/images/editorial/truck.webp');
});

it('only offers food categories to shoppers and new businesses',()=>{
 expect(foodKinds).toEqual(['Bakery','Prepared food','Pantry','Produce','Dairy & eggs','Drinks']);
 for (const type of selectableBusinessTypes) {
   for (const suggestion of suggestionsFor(type)) {
     expect(foodSpecialties).toContain(suggestion.category);
   }
 }
});
