'use client';
import {useState,useRef} from 'react';
import Papa from 'papaparse';
import {prospectIntake} from '@/lib/prospectIntake';
import {authenticatedApiFetch} from '@/lib/api/authenticated-fetch';
import {z} from 'zod';
type Row=z.infer<typeof prospectIntake>;
export default function ProspectCSV({saved}:{saved:()=>void}){
 const [rows,setRows]=useState<Row[]>([]),[message,setMessage]=useState(''),[busy,setBusy]=useState(false);
 const lock=useRef(false),generation=useRef(0);
 async function read(file:File|undefined){
  const version=++generation.current;setRows([]);setMessage('');
  if(!file)return;if(file.size>128*1024){setMessage('CSV must be 128 KB or smaller.');return;}
  try{const result=Papa.parse<Record<string,string>>(await file.text(),{header:true,skipEmptyLines:'greedy',transformHeader:h=>h.trim()});
   if(version!==generation.current)return;
   if(result.errors.length||result.data.length<1||result.data.length>50){setMessage('Use a valid CSV with 1–50 data rows.');return;}
   const valid:Row[]=[];
   for(const [i,row] of result.data.entries()){const parsed=prospectIntake.safeParse(row);if(!parsed.success){setMessage('Row '+(i+1)+': '+parsed.error.issues.map(x=>x.path.join('.')+' '+x.message).join('; '));return;}valid.push(parsed.data);}
   setRows(valid);setMessage(valid.length+' validated rows. Review the preview before importing.');
  }catch{if(version===generation.current)setMessage('Unable to read file.');}
 }
 async function save(){if(lock.current||!rows.length)return;lock.current=true;setBusy(true);
  try{const r=await authenticatedApiFetch('/api/admin/discovery-prospects',{method:'PUT',body:JSON.stringify({rows})});const d=await r.json();if(!r.ok)throw Error(d.error||'Import failed');setMessage(d.created+' added to pending review; '+d.skipped.length+' skipped. '+d.skipped.map((x:{row:number;reason:string})=>'Row '+x.row+': '+x.reason).join('; '));setRows([]);saved();}
  catch(e){setMessage(e instanceof Error?e.message:'Import failed');}finally{lock.current=false;setBusy(false);}
 }
 return <details className="rounded-xl border p-4"><summary className="cursor-pointer font-semibold">Import business CSV</summary><p className="mt-3 text-sm">Use these columns: name, category, area, products, sourceUrl, website, instagram, facebook, notes. Leave a link blank if the business does not have it. Products is a description, not a product listing. Every record remains private pending manual review.</p><a className="underline text-sm" href={'data:text/csv;charset=utf-8,'+encodeURIComponent('name,category,area,products,sourceUrl,website,instagram,facebook,notes\n')} download="freshpick-business-template.csv">Download blank CSV template</a><label className="block mt-3">Choose CSV<input className="block mt-2 max-w-full" type="file" accept=".csv,text/csv" disabled={busy} onChange={e=>void read(e.target.files?.[0])}/></label>{message&&<p role="status" className="text-sm mt-3 break-words">{message}</p>}{rows.length>0&&<><div className="max-h-56 overflow-auto mt-3">{rows.map((r,i)=><p key={i} className="text-sm py-1">{r.name} · {r.category} · {r.area}</p>)}</div><button type="button" className="border rounded-lg px-4 py-2 mt-3" disabled={busy} onClick={()=>void save()}>Import {rows.length} pending records</button></>}</details>;
}
