import {editorialCategories,editorialPage,editorialHref,matchTraditions} from '@/lib/editorialListing';
it('lists all published records exactly once across pages',()=>{
 const rows=Array.from({length:501},(_,id)=>({id,category:'New CMS category'}));
 const pages=editorialPage(rows,'1').pages;
 expect(Array.from({length:pages},(_,i)=>editorialPage(rows,String(i+1)).entries).flat()).toEqual(rows);
 expect(editorialPage(rows,'9999').page).toBe(pages);
 expect(editorialCategories(rows)).toEqual(['New CMS category']);
});
it('preserves filters across navigation and resets invalid pages',()=>{
 expect(editorialHref('/guides',{q:'hoppers & tea',area:'',kind:'Food guide'},2)).toBe('/guides?q=hoppers+%26+tea&kind=Food+guide&page=2');
 expect(editorialPage([], 'invalid')).toMatchObject({page:1,pages:1,total:0,start:0,end:0});
});
it('finds breakfast traditions by multiple meaningful terms',()=>{
 const rows=[{title:'Hoppers and breakfast culture',summary:'Sri Lankan food',category:'Everyday food',aliases:['appa']},{title:'Christmas cake',summary:'Festive food',category:'Christmas',aliases:[]}];
 expect(matchTraditions(rows,'hoppers breakfast','Everyday food')).toEqual([rows[0]]);
 expect(matchTraditions(rows,'appa','')).toEqual([rows[0]]);
});
