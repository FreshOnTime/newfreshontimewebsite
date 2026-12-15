import {discoveryPreferencePath,normalizeDiscoveryPreference} from '@/lib/discoveryPreferences';
import {parseMenuText} from '@/lib/menuTextIntake';
it('normalizes only supported discovery scopes and encodes area input',()=>{
 expect(normalizeDiscoveryPreference({scope:'https://elsewhere.test',area:'  Colombo  '})).toEqual({scope:'',area:'Colombo'});
 expect(discoveryPreferencePath({scope:'dining',area:'A & B'})).toBe('/discover?scope=dining&area=A+%26+B');
 expect(discoveryPreferencePath(null)).toBe('/discover');
});
it('creates private-ready drafts without guessing prices or dietary claims',()=>{
 expect(parseMenuText('Tea | Black tea | 100\nCake | Chocolate cake','Prepared food')).toEqual([
 {name:'Tea',description:'Black tea',kind:'Prepared food',price:100,madeToOrder:false,dietaryTags:[]},
 {name:'Cake',description:'Chocolate cake',kind:'Prepared food',price:null,madeToOrder:false,dietaryTags:[]}]);
});
it('rejects invalid prices, missing descriptions and excessive rows',()=>{
 expect(()=>parseMenuText('Tea | Black tea | -1','Drinks')).toThrow();
 expect(()=>parseMenuText('Tea','Drinks')).toThrow();
 expect(()=>parseMenuText(Array(31).fill('Tea | Black tea').join('\n'),'Drinks')).toThrow();
});
