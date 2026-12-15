import {productDraftRow} from './productIntake';
import {makerKinds} from './makers';
import type {z} from 'zod';
export type MenuDraft=z.infer<typeof productDraftRow>;
export function parseMenuText(text:string,kind:typeof makerKinds[number]):MenuDraft[]{
 if(text.length>12000)throw Error('Paste up to 12,000 characters.');
 const lines=text.split(/\r?\n/).map(l=>l.trim()).filter(Boolean);
 if(!lines.length||lines.length>30)throw Error('Enter 1–30 offerings, one per line.');
 return lines.map((line,index)=>{
  const fields=line.split('|').map(s=>s.trim());
  if(fields.length<2||fields.length>3)throw Error('Line '+(index+1)+': use Name | Description | Price (optional).');
  const [name,description,price='']=fields;
  if(price&&!/^\d+(?:\.\d{1,2})?$/.test(price))throw Error('Line '+(index+1)+': enter a numeric price or leave it blank.');
  const result=productDraftRow.safeParse({name,description,kind,price:price?Number(price):null,madeToOrder:false,dietaryTags:[]});
  if(!result.success)throw Error('Line '+(index+1)+': check name, description, category and price.');
  return result.data;
 });
}
