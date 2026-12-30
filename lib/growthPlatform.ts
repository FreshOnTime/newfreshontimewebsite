import {sources} from './discoveryAttribution';
import {z} from 'zod';
export const id=z.string().min(1).max(120).regex(/^[a-zA-Z0-9_-]+$/);
// A view or click belongs to a business page (supplierId) or an independent listing (prospectId).
export const eventInput=z.object({supplierId:id.optional(),prospectId:id.optional(),itemId:id.optional(),kind:z.enum(['profile_view','item_view','contact_click']),session:z.string().uuid(),visitor:z.string().uuid().optional(),source:z.enum(sources).optional(),whatsapp:z.boolean().optional()}).strict().refine(x=>!!x.supplierId!==!!x.prospectId).refine(x=>!x.prospectId||!x.itemId&&x.kind!=='item_view').refine(x=>x.kind!=='item_view'||!!x.itemId).refine(x=>x.kind!=='profile_view'||!x.itemId);
const accountId=id;
const money=z.number().int().positive().max(100000000);
const text=(max:number)=>z.string().trim().min(1).max(max);
export const customerAction=z.discriminatedUnion('action',[
 z.object({action:z.literal('request'),accountId,supplierId:id,itemId:id.optional(),title:text(100),requirement:text(1500),kind:z.enum(['custom','wholesale']),quantity:z.number().int().positive().max(100000),budget:money.nullable(),neededBy:z.string().datetime()}).strict(),
 z.object({action:z.literal('requestMultiple'),accountId,supplierIds:z.array(id).min(2).max(5).refine(ids=>new Set(ids).size===ids.length),title:text(100),requirement:text(1500),kind:z.enum(['custom','wholesale']),quantity:z.number().int().positive().max(100000),budget:money.nullable(),neededBy:z.string().datetime()}).strict(),
 z.object({action:z.literal('select'),accountId,requestId:id,version:z.string().datetime(),amount:money,terms:text(1500)}).strict(),
 z.object({action:z.literal('close'),accountId,requestId:id}).strict(),
 z.object({action:z.literal('claim'),accountId,prospectId:id,evidence:text(2000)}).strict(),
]);
export const businessAction=z.discriminatedUnion('action',[
 z.object({action:z.literal('trial'),accountId,tier:z.enum(['growth','trade'])}).strict(),
 z.object({action:z.literal('quote'),accountId,requestId:id,version:z.string().datetime(),amount:money,terms:text(1500)}).strict(),
 z.object({action:z.literal('lead'),accountId,requestId:id,version:z.string().datetime(),stage:z.enum(['new','contacted','won','lost']),notes:z.string().trim().max(2000),followUpAt:z.string().datetime().nullable()}).strict(),
 z.object({action:z.literal('wholesale'),accountId,itemId:id,moq:z.number().int().positive().max(100000),unit:text(40),unitPrice:money.nullable(),leadDays:z.number().int().min(0).max(365),terms:text(1000),published:z.boolean()}).strict(),
]);
export const adminAction=z.discriminatedUnion('action',[
 z.object({action:z.literal('claim'),id,version:z.string().datetime(),decision:z.enum(['verified','rejected']),notes:text(2000),confirmed:z.boolean()}).strict(),
 z.object({action:z.literal('sponsor'),supplierId:id,expiresAt:z.string().datetime().nullable(),notes:text(500)}).strict(),
 z.object({action:z.literal('plan'),supplierId:id,tier:z.enum(['free','growth','trade']),expiresAt:z.string().datetime().nullable(),notes:text(500)}).strict(),
 z.object({action:z.literal('moderateTrade'),itemId:id,blocked:z.boolean(),notes:text(500)}).strict(),
]);
export function effectiveTier(plan:{tier:string;expiresAt:Date|null}|null,now=new Date()){
 return plan&&plan.expiresAt&&plan.expiresAt>now&&(plan.tier==='growth'||plan.tier==='trade')?plan.tier:'free';
}
export function tradeLimit(tier:string){return tier==='trade'?100:tier==='growth'?20:3;}
export function validNeededBy(value:string,now=new Date()){const date=new Date(value);return date>now&&date.getTime()<=now.getTime()+365*86400000;}
export const requestTransition=(status:string,action:'quote'|'select'|'close')=>action==='quote'?(status==='open'||status==='quoted'):action==='select'?status==='quoted':status!=='closed';

export function activeRequestWhere(now:Date){return {status:{in:['open','quoted']},neededBy:{gt:now}};}
export function displayRequestStatus(status:string,neededBy:string|Date,now=new Date()){return (status==='open'||status==='quoted')&&new Date(neededBy)<=now?'expired':status;}
export function quoteSelectionWhere(userId:string,d:{requestId:string;version:string;amount:number;terms:string},now:Date){return {id:d.requestId,userId,status:'quoted',neededBy:{gt:now},updatedAt:new Date(d.version),quoteAmount:d.amount,quoteTerms:d.terms};}
