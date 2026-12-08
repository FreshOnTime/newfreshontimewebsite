import {menuQr} from '@/lib/menuQr';
import {menuAiConfig,menuAiInput,normalizeAiMenu} from '@/lib/menuAiIntake';
it('generates deterministic QR artwork with a four-module quiet zone',()=>{
 const qr=menuQr('https://www.freshpick.lk/makers/sample/menu');
 expect(qr).toEqual(menuQr('https://www.freshpick.lk/makers/sample/menu'));
 expect(qr.dimension).toBeGreaterThanOrEqual(29);
 expect(qr.path).toContain('M4 4h1v1h-1z');
 expect(qr.svg).toContain('shape-rendering="crispEdges"');
 expect(menuQr('https://www.freshpick.lk/makers/other/menu').path).not.toBe(qr.path);
 expect(()=>menuQr('javascript:alert(1)')).toThrow();
});
it('requires explicit consent and complete secure server configuration',()=>{
 expect(menuAiInput.safeParse({text:'Tea menu',kind:'Drinks',consent:false}).success).toBe(false);
 expect(menuAiConfig({})).toBeNull();
 expect(menuAiConfig({FRESHPICK_AI_MENU_URL:'http://example.com/chat',FRESHPICK_AI_MENU_MODEL:'model',FRESHPICK_AI_MENU_KEY:'key'})).toBeNull();
});
it('accepts bounded draft rows but rejects invented extra fields and invalid prices',()=>{
 expect(normalizeAiMenu(JSON.stringify({rows:[{name:'Tea',description:'Black tea',price:null}]}),'Drinks')).toEqual([{name:'Tea',description:'Black tea',price:null,kind:'Drinks',madeToOrder:false,dietaryTags:[]}]);
 expect(()=>normalizeAiMenu(JSON.stringify({rows:[{name:'Tea',description:'Black tea',price:-1}]}),'Drinks')).toThrow();
 expect(()=>normalizeAiMenu(JSON.stringify({rows:[{name:'Tea',description:'Black tea',price:50,published:true}]}),'Drinks')).toThrow();
});
