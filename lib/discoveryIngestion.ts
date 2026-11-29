import {createHash,timingSafeEqual} from 'node:crypto';
import {z} from 'zod';
import prisma from '@/lib/prisma';

const categories=['Restaurant','Café','Café / mobile coffee','Bakery','Home bakery','Home kitchen','Home catering','Grazing / catering','Food experiences','Pantry goods','Specialty food','Craft beverage','Nut butter','Chocolate','Coffee','Tea','Food gifts','Gift hampers','Grocery','Produce','Grower','Dairy & eggs','Food truck','Pop-up'] as const;
const safeUrl=z.string().max(500).url().refine(value=>{try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&!Array.from(u.searchParams.keys()).some(k=>/token|secret|password|session|api.?key|authorization/i.test(k));}catch{return false;}},'Expected a public HTTPS source URL');
export const discoveryBatchSchema=z.object({
 records:z.array(z.object({
 name:z.string().trim().min(2).max(150),category:z.enum(categories),area:z.string().trim().min(1).max(100),
 sourceUrl:safeUrl,website:safeUrl.optional(),products:z.array(z.string().trim().min(1).max(120)).max(10),
 authorizationReference:z.string().trim().min(5).max(300),retrievedAt:z.string().datetime({offset:true}),
 }).strict()).min(1).max(25)
}).strict();
type Batch=z.infer<typeof discoveryBatchSchema>;
export function ingestionAuthorized(header:string|null,secret:string|undefined){
 if(!secret||secret.length<32||!header?.startsWith('Bearer '))return false;
 const hash=(v:string)=>createHash('sha256').update(v).digest();
 return timingSafeEqual(hash(header.slice(7)),hash(secret));
}
function urlKey(value?:string|null){
 if(!value)return '';
 try{const u=new URL(value);u.hash='';u.hostname=u.hostname.toLowerCase().replace(/^www\./,'');for(const k of [...u.searchParams.keys()])if(/^utm_|^fbclid$|^gclid$/i.test(k))u.searchParams.delete(k);u.searchParams.sort();u.pathname=u.pathname.replace(/\/+$/,'')||'/';return u.href;}catch{return '';}
}
const nameKey=(value?:string|null)=>(value||'').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
type Identity={name:string;area?:string|null;website?:string|null;sourceUrl?:string|null};
function identityKeys(row:Identity){return [urlKey(row.sourceUrl),urlKey(row.website),row.area?'name:'+nameKey(row.name)+'|'+nameKey(row.area):''].filter(Boolean);}
export function prepareDiscoveryBatch(batch:Batch,existing:Identity[]){
 const keys=new Set(existing.flatMap(identityKeys));
 const records=[];let duplicates=0;
 for(const item of batch.records){
  const candidates=identityKeys(item);
  if(candidates.some(k=>keys.has(k))){duplicates++;continue;}
  candidates.forEach(k=>keys.add(k));
  records.push({id:'fp-ing-'+createHash('sha256').update(urlKey(item.sourceUrl)).digest('hex').slice(0,40),
   name:item.name,category:item.category,area:item.area,sourceUrl:item.sourceUrl,website:item.website,
   products:[...new Set(item.products)].join('; ').slice(0,600)||null,reviewStatus:'pending',permissionStatus:'not_assessed',
   reviewedAt:null,reviewNotes:'Source observed '+item.retrievedAt+'; acquisition authorization reference: '+item.authorizationReference+'. Verify facts and publication rights before approval.'});
 }
 return {records,duplicates};
}
export async function stageDiscoveryBatch(batch:Batch){
 return prisma.$transaction(async tx=>{
  // Bound the prototype's duplicate scan; never silently omit existing records.
  const [prospects,owners]=await Promise.all([
   tx.discoveryProspect.findMany({take:10001,select:{name:true,area:true,sourceUrl:true,website:true}}),
   tx.supplier.findMany({take:10001,select:{name:true,makerTown:true,city:true,businessWebsite:true}})
  ]);
  if(prospects.length>10000||owners.length>10000)throw Error('Indexed entity resolution required');
  const {records,duplicates}=prepareDiscoveryBatch(batch,[...prospects,...owners.map(o=>({name:o.name,area:o.makerTown||o.city,website:o.businessWebsite}))]);
  const inserted=records.length?await tx.discoveryProspect.createMany({data:records,skipDuplicates:true}):{count:0};
  return {received:batch.records.length,created:inserted.count,duplicates:duplicates+records.length-inserted.count};
 },{isolationLevel:'Serializable'});
}
