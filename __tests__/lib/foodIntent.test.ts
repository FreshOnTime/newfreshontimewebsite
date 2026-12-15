import {foodIntent,discoveryIntentHref} from '@/lib/foodIntent';
describe('food intent',()=>{
 it('extracts explicitly stated price and location',()=>expect(foodIntent('birthday cakes under Rs. 5,000 in Colombo')).toEqual({q:'birthday cakes',area:'Colombo',maxPrice:'5000'}));
 it('leaves ordinary queries intact',()=>expect(foodIntent('artisan bread')).toEqual({q:'artisan bread',area:'',maxPrice:''}));
 it('rejects invalid budgets',()=>expect(foodIntent('cake under 0').maxPrice).toBe(''));
 it('respects a manually selected area',()=>expect(discoveryIntentHref('cake in Colombo','Kandy')).toBe('/discover?q=cake&area=Kandy'));
 it('handles non-string inputs safely',()=>expect(foodIntent(['cake']).q).toBe(''));
});
