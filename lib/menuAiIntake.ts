import {z} from 'zod';
import {makerKinds} from './makers';
import {productDraftRow} from './productIntake';
export const menuAiInput=z.object({text:z.string().trim().min(3).max(8000),kind:z.enum(makerKinds),consent:z.literal(true)}).strict();
const extracted=z.object({name:z.string().trim().min(2).max(120),description:z.string().trim().min(2).max(2000),price:z.number().min(.01).max(9999999999.99).multipleOf(.01).nullable()}).strict();
const output=z.object({rows:z.array(extracted).min(1).max(30)}).strict();
export function normalizeAiMenu(content:string,kind:typeof makerKinds[number]){
 if(content.length>40000)throw Error('Menu response too large');
 const {rows}=output.parse(JSON.parse(content));
 return rows.map(row=>productDraftRow.parse({...row,kind,madeToOrder:false,dietaryTags:[]}));
}
export function menuAiConfig(env:Record<string,string|undefined>){
 const url=env.FRESHPICK_AI_MENU_URL,model=env.FRESHPICK_AI_MENU_MODEL,key=env.FRESHPICK_AI_MENU_KEY;
 if(!url||!model||!key)return null;
 try{const parsed=new URL(url);if(parsed.protocol!=='https:'||parsed.username||parsed.password||parsed.search||parsed.hash)return null;return {url:parsed.href,model,key};}catch{return null;}
}
