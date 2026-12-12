import {readLocalPicks,savedMutation,savedPick} from '@/lib/savedDiscovery';
const pick={href:'/makers/example/items/cake',title:'Cake',kind:'Product'};
it('accepts only bounded internal discovery paths',()=>{
 expect(savedPick.safeParse(pick).success).toBe(true);
 for(const href of ['https://evil.example','//evil.example','/admin','/makers/../admin','/makers/x?next=evil','/makers/x%2f..'])expect(savedPick.safeParse({...pick,href}).success).toBe(false);
});
it('deduplicates browser picks and rejects malformed values',()=>{
 expect(readLocalPicks(JSON.stringify([pick,pick,{...pick,title:''},{href:'/admin'}]))).toEqual([pick]);
 expect(readLocalPicks('bad')).toEqual([]);
});
it('requires an account scope and rejects extra ownership fields',()=>{
 expect(savedMutation.safeParse({action:'save',accountId:'a',pick}).success).toBe(true);
 expect(savedMutation.safeParse({action:'save',accountId:'a',pick,userId:'b'}).success).toBe(false);
 expect(savedMutation.safeParse({action:'import',accountId:'a',picks:Array(101).fill(pick)}).success).toBe(false);
});
