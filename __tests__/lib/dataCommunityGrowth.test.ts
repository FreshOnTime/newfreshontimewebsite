import {collectionAction,shareToken} from '@/lib/discoveryCollections';
import {prospectBatch,prospectKey} from '@/lib/prospectIntake';
import {businessAction} from '@/lib/growthPlatform';
it('validates explicit private collections and bounded saved paths',()=>{const x={action:'create',accountId:'owner',title:'Weekend cafés',hrefs:['/makers/cafe']};expect(collectionAction.safeParse(x).success).toBe(true);expect(collectionAction.safeParse({...x,shareToken:'public'}).success).toBe(false);expect(collectionAction.safeParse({...x,hrefs:['/admin']}).success).toBe(false);expect(collectionAction.safeParse({...x,hrefs:['/makers/cafe','/makers/cafe']}).success).toBe(false);expect(shareToken.safeParse('a'.repeat(64)).success).toBe(true);});
it('normalizes in-file duplicate keys and bounds intake',()=>{expect(prospectKey('Cafe-A','Colombo  5')).toBe(prospectKey('Cafe A','Colombo5'));expect(prospectBatch.safeParse({rows:[]}).success).toBe(false);});
it('validates private lead fields without accepting arbitrary stages',()=>{const x={action:'lead',accountId:'a',requestId:'r',version:'2026-12-02T00:00:00Z',stage:'won',notes:'Confirmed by business',followUpAt:null};expect(businessAction.safeParse(x).success).toBe(true);expect(businessAction.safeParse({...x,stage:'paid'}).success).toBe(false);});

import {parseProductCSVRow} from '@/lib/productIntake';
import {searchTerms} from '@/lib/discoveryMatching';
it('imports bounded draft data and rejects invalid prices and dietary tags',()=>{const row={name:'Cake',description:'Chocolate cake',kind:'Bakery',price:'1250.50',madeToOrder:'yes',dietaryTags:'eggless'};expect(parseProductCSVRow(row)).toMatchObject({price:1250.5,madeToOrder:true,dietaryTags:['eggless']});expect(()=>parseProductCSVRow({...row,price:'1e5'})).toThrow();expect(()=>parseProductCSVRow({...row,dietaryTags:'allergen-free'})).toThrow();});
it('corrects selected common food spelling errors',()=>expect(searchTerms('choclate cofee')).toEqual(['chocolate','coffee']));
