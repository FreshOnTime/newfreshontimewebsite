import {z} from 'zod';
import {makerKinds} from './makers';
export const dietaryTags=['vegetarian','vegan','eggless'] as const;
export const dietaryLabels={vegetarian:'Vegetarian',vegan:'Vegan',eggless:'Eggless'} as const;
export const dietaryTagSchema=z.array(z.enum(dietaryTags)).max(3).transform(tags=>[...new Set(tags)]);
export const productDraftRow=z.object({name:z.string().trim().min(2).max(120),description:z.string().trim().min(2).max(2000),kind:z.enum(makerKinds),price:z.number().min(.01).max(9999999999.99).multipleOf(.01).nullable(),madeToOrder:z.boolean(),dietaryTags:dietaryTagSchema}).strict();
export const productDraftBatch=z.object({rows:z.array(productDraftRow).min(1).max(30)}).strict();
export function parseProductCSVRow(row:Record<string,string>){
 const price=(row.price||'').trim();
 if(price&&!/^\d+(?:\.\d{1,2})?$/.test(price))throw Error('Price must be blank or a positive decimal with at most two decimal places.');
 const order=(row.madeToOrder||'').trim().toLowerCase();
 if(order!=='yes'&&order!=='no')throw Error('madeToOrder must be yes or no.');
 return productDraftRow.parse({name:row.name,description:row.description,kind:row.kind,price:price?Number(price):null,madeToOrder:order==='yes',dietaryTags:(row.dietaryTags||'').split(';').map(x=>x.trim().toLowerCase()).filter(Boolean)});
}
