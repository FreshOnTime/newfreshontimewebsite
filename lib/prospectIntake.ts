import {z} from 'zod';
export const intakeCategories=['Restaurant','Café','Café / mobile coffee','Home catering','Grazing / catering','Food experiences','Bakery','Home bakery','Home kitchen','Pantry goods','Specialty food','Craft beverage','Nut butter','Chocolate','Coffee','Tea','Food gifts','Gift hampers','Grocery','Produce','Grower','Dairy & eggs','Food truck','Pop-up'] as const;
export function normalizePublicSource(value:string){
 const u=new URL(value);
 if(u.protocol!=='https:'||u.username||u.password)throw Error('Use a public HTTPS source.');
 u.hash='';
 for(const key of [...u.searchParams.keys()])if(/^utm_/i.test(key)||['fbclid','gclid'].includes(key.toLowerCase()))u.searchParams.delete(key);
 return u.href;
}
const source=z.string().trim().max(500).url().refine(v=>{try{normalizePublicSource(v);return true;}catch{return false;}});
const social=(host:string)=>z.union([source.refine(v=>{try{const h=new URL(v).hostname;return h===host||h.endsWith('.'+host);}catch{return false;}},'Use a '+host+' link'),z.literal('')]).optional();
export const prospectIntake=z.object({name:z.string().trim().min(2).max(120),category:z.enum(intakeCategories),area:z.string().trim().min(2).max(100),products:z.string().trim().max(500),sourceUrl:source,website:z.union([source,z.literal('')]),instagram:social('instagram.com'),facebook:social('facebook.com'),notes:z.string().trim().min(5).max(2000)}).strict();

export const prospectBatch=z.object({rows:z.array(prospectIntake).min(1).max(50)}).strict();
export function prospectKey(name:string,area:string){return [name,area].map(s=>s.normalize('NFKC').trim().toLowerCase().replace(/[^\p{L}\p{N}]+/gu,'')).join(':');}
