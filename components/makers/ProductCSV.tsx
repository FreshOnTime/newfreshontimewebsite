'use client';
import {useRef,useState} from 'react';
import Papa from 'papaparse';
import {parseProductCSVRow,type productDraftRow} from '@/lib/productIntake';
import type {z} from 'zod';
import {authenticatedApiFetch} from '@/lib/api/authenticated-fetch';
type Draft=z.infer<typeof productDraftRow>;
export default function ProductCSV({reload,disabled}:{reload:()=>void;disabled:boolean}){
 const [rows,setRows]=useState<Draft[]>([]),[notice,setNotice]=useState(''),[busy,setBusy]=useState(false);
 const version=useRef(0),lock=useRef(false);
 async function read(file?:File){
  const n=++version.current;setRows([]);setNotice('');if(!file)return;
  if(file.size>128*1024){setNotice('CSV must be under 128 KB.');return;}
  try{const data=Papa.parse<Record<string,string>>(await file.text(),{header:true,skipEmptyLines:'greedy',transformHeader:h=>h.trim()});
   if(n!==version.current)return;
   if(data.errors.length||data.data.length<1||data.data.length>30)throw Error('Use a valid CSV with 1–30 rows.');
   const parsed=data.data.map((row,i)=>{try{return parseProductCSVRow(row);}catch(e){throw Error('Row '+(i+1)+': '+(e instanceof Error?e.message:'Invalid product'));}});
   setRows(parsed);setNotice(parsed.length+' products ready for draft import.');
  }catch(e){if(n===version.current)setNotice(e instanceof Error?e.message:'Unable to read CSV.');}
 }
 async function save(){if(lock.current||disabled||!rows.length)return;lock.current=true;setBusy(true);
  try{const r=await authenticatedApiFetch('/api/suppliers/maker',{method:'POST',body:JSON.stringify({action:'importDrafts',rows})});const d=await r.json();if(!r.ok)throw Error(d.error||'Import failed.');setRows([]);setNotice(d.created+' private drafts created, '+d.skipped+' duplicates skipped. Review and publish individually.');reload();}
  catch(e){setNotice(e instanceof Error?e.message:'Import failed.');}finally{lock.current=false;setBusy(false);}
 }
 return <details className="rounded-xl border p-4 space-y-3"><summary className="font-semibold cursor-pointer">Import product drafts from CSV</summary><p className="text-sm">No automatic publishing. Include name, description, kind, price (optional), madeToOrder (yes/no), dietaryTags (optional; vegetarian, vegan or eggless separated by semicolons). Confirm dietary claims before publishing.</p><a className="underline text-sm" href={'data:text/csv;charset=utf-8,'+encodeURIComponent('name,description,kind,price,madeToOrder,dietaryTags\n')} download="freshpick-product-template.csv">Download CSV template</a><label className="block text-sm">Choose product CSV<input type="file" accept=".csv,text/csv" className="block mt-2 max-w-full" disabled={busy||disabled} onChange={e=>void read(e.target.files?.[0])}/></label>{notice&&<p role="status" className="text-sm break-words">{notice}</p>}{rows.length>0&&<><div className="max-h-48 overflow-auto">{rows.map((r,i)=><p key={i} className="text-sm">{r.name} · {r.kind} · {r.price===null?'Price on request':'LKR '+r.price}</p>)}</div><button className="ws-button ws-button-primary" type="button" disabled={busy||disabled} onClick={()=>void save()}>Import private drafts</button></>}</details>;
}
