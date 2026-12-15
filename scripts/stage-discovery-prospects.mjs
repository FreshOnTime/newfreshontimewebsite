#!/usr/bin/env node
// Imports permitted public BUSINESS facts, not social accounts or personal data.
// Dry run by default. No network fetches and no automatic publication.
import {createHash} from 'node:crypto';
import {readFile,stat} from 'node:fs/promises';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {z} from 'zod';

const categories=['Restaurant','Café','Café / mobile coffee','Bakery','Home bakery','Home kitchen','Home catering','Grazing / catering','Food experiences','Pantry goods','Specialty food','Craft beverage','Nut butter','Chocolate','Coffee','Tea','Food gifts','Gift hampers','Grocery','Produce','Grower','Dairy & eggs','Food truck','Pop-up'];
const recordSchema=z.object({
 name:z.string().trim().min(2).max(150),
 category:z.enum(categories),
 area:z.string().trim().min(1).max(100),
 products:z.string().trim().max(600).optional(),
 website:z.string().max(500).optional(),
 instagram:z.string().max(500).optional(),
 facebook:z.string().max(500).optional(),
 tiktok:z.string().max(500).optional(),
 sourceUrl:z.string().max(500),
 sourceKind:z.enum(['owner_submission','licensed_directory','authorized_api','permitted_public_site','manual_research']),
 authorizationReference:z.string().trim().min(5).max(300),
 retrievedAt:z.string().datetime({offset:true}),
}).strict();
const links=['sourceUrl','website','instagram','facebook','tiktok'];
const socialHosts={instagram:'instagram.com',facebook:'facebook.com',tiktok:'tiktok.com'};
function normalizeUrl(input,expectedHost){
 if(!input)return null;
 const url=new URL(input);
 if(url.protocol!=='https:'||url.username||url.password||url.port)throw Error('Only public HTTPS URLs without credentials are accepted');
 const host=url.hostname.toLowerCase().replace(/^www\./,'').replace(/^m\.facebook\.com$/,'facebook.com');
 if(expectedHost&&host!==expectedHost)throw Error('Unexpected social hostname');
 if([...url.searchParams.keys()].some(k=>/token|secret|password|session|api.?key|authorization/i.test(k)))throw Error('URL may contain credentials');
 url.hash='';
 for(const k of [...url.searchParams.keys()])if(/^utm_|^fbclid$|^gclid$|^igshid$/i.test(k))url.searchParams.delete(k);
 url.searchParams.sort();
 url.pathname=url.pathname.replace(/\/+$/,'')||'/';
 return url.href;
}
const textKey=value=>(value||'').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
function keys(row){
 const area=textKey(row.area||row.makerTown||row.city);
 const name=textKey(row.name);
 return [
 ...links.flatMap(k=>{try{const url=normalizeUrl(row[k]);return url?['url:'+url.replace(/^https:\/\/(?:www\.|m\.(?=facebook\.com))/,'https://')]:[];}catch{return [];}}),
 ...(name&&area?['name-area:'+name+'|'+area]:[]),
 ];
}
export function prepareCandidates(input,existing=[]){
 if(!Array.isArray(input)||input.length<1||input.length>500)throw Error('Provide a JSON array of 1–500 candidates');
 const seen=new Set(existing.flatMap(keys)),accepted=[],duplicates=[],rejected=[];
 input.forEach((raw,index)=>{
  try{
   const d=recordSchema.parse(raw);
   const normalized=Object.fromEntries(links.map(k=>[k,normalizeUrl(d[k],socialHosts[k])]));
   const candidate={id:'fp-ing-'+createHash('sha256').update(normalized.sourceUrl).digest('hex').slice(0,40),name:d.name,category:d.category,area:d.area,products:d.products||null,...normalized,
    reviewStatus:'pending',permissionStatus:'not_assessed',reviewedAt:null,
    reviewNotes:'Ingestion source: '+d.sourceKind+'; retrieved: '+d.retrievedAt+'; collection authorization reference: '+d.authorizationReference+'. Publication rights and factual details must still be reviewed.'};
   const candidateKeys=keys(candidate);
   if(candidateKeys.some(k=>seen.has(k))){duplicates.push({row:index+1,reason:'Existing or repeated business/source match; review manually'});return;}
   candidateKeys.forEach(k=>seen.add(k));accepted.push(candidate);
  }catch{rejected.push({row:index+1,reason:'Invalid candidate schema or public source URL'});}
 });
 return {accepted,duplicates,rejected};
}
async function main(){
 const args=process.argv.slice(2),file=args[0];
 if(!file||args.length>2||(args.length===2&&args[1]!=='--apply'))throw Error('Usage: node scripts/stage-discovery-prospects.mjs candidates.json [--apply]');
 if((await stat(file)).size>2*1024*1024)throw Error('Input exceeds 2 MiB');
 const raw=JSON.parse(await readFile(file,'utf8'));
 if(!args.includes('--apply')){
  const result=prepareCandidates(raw);
  console.log(JSON.stringify({mode:'dry-run',...result},null,2));
  if(result.rejected.length)process.exitCode=1;
  return;
 }
 const url=process.env.FRESHPICK_DISCOVERY_DATABASE_URL;
 if(!url)throw Error('Set FRESHPICK_DISCOVERY_DATABASE_URL explicitly for the intended staging database');
 const {PrismaClient}=await import('@prisma/client');
 const db=new PrismaClient({datasourceUrl:url});
 try{
  const result=await db.$transaction(async tx=>{
   const [existing,owners]=await Promise.all([
    tx.discoveryProspect.findMany({select:{name:true,area:true,sourceUrl:true,website:true,instagram:true,facebook:true,tiktok:true}}),
    tx.supplier.findMany({select:{name:true,makerTown:true,city:true,businessWebsite:true,businessInstagram:true,businessFacebook:true,businessTikTok:true}}),
   ]);
   const result=prepareCandidates(raw,[...existing,...owners.map(o=>({...o,website:o.businessWebsite,instagram:o.businessInstagram,facebook:o.businessFacebook,tiktok:o.businessTikTok}))]);
   if(result.rejected.length)throw Error('Invalid candidates: run dry-run and correct before applying');
   const created=await tx.discoveryProspect.createMany({data:result.accepted,skipDuplicates:true});
   return {mode:'apply',created:created.count,duplicates:result.duplicates.length,concurrentDuplicates:result.accepted.length-created.count};
  },{isolationLevel:'Serializable'});
  console.log(JSON.stringify(result,null,2));
 }finally{await db.$disconnect();}
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 main().catch(()=>{console.error('Ingestion failed. Check input, explicit staging database configuration and transaction conflicts; no credentials or raw errors are printed.');process.exitCode=1;});
}
