'use client';
import {useState} from 'react';
import Link from 'next/link';
import {authenticatedApiFetch} from '@/lib/api/authenticated-fetch';
import {groups,sourceOf,type Candidate} from '@/lib/mapImport';

type Row=Candidate & {proof:string};
async function post(body:object) {
  const res=await authenticatedApiFetch('/api/admin/discovery-prospects/maps',{method:'POST',body:JSON.stringify(body)});
  const data=await res.json().catch(()=>null);
  if (!res.ok || !data) throw Error(data?.error || 'Unable to finish. Try a smaller search.');
  return data;
}
export default function MapImport({saved}:{saved:(status:string)=>void}) {
  const [source,setSource]=useState('osm');
  const [rows,setRows]=useState<Row[]>([]);
  const [picked,setPicked]=useState<string[]>([]);
  const [busy,setBusy]=useState(false);
  const [notice,setNotice]=useState('');
  const [ids,setIds]=useState<string[]>([]);
  const [page,setPage]=useState(0);
  const shown=rows.slice(page*50,page*50+50);
  function reset() {setRows([]);setPicked([]);setPage(0);setNotice('');setIds([]);}
  async function preview(data:FormData) {
    reset();setBusy(true);
    try {
      const filters={radius:Number(data.get('radius')),groups:data.getAll('groups')};
      if (!filters.groups.length) throw Error('Choose one or more categories.');
      let features;
      if (source==='overture') {
        const file=data.get('file');
        if (!(file instanceof File) || !file.size || file.size>3500000) throw Error('Choose a GeoJSON file up to 3.5 MB.');
        features=JSON.parse(await file.text()).features;
        if (!Array.isArray(features)||!features.length||features.length>4000) throw Error('Choose a FeatureCollection with 1 to 4,000 places.');
      }
      const result=await post({action:source,filters,features});
      setRows(result.rows);
      setNotice(result.rows.length+' new · '+result.duplicates+' duplicates or exclusions · '+result.excluded+' outside filters or unsupported.'+(result.limited?' Result limit reached. Narrow your search.':''));
    } catch(e) {setNotice(e instanceof SyntaxError?'Check the GeoJSON format.':e instanceof Error?e.message:'Search failed.');}
    finally {setBusy(false);}
  }
  async function save(publish:boolean) {
    if (publish && !window.confirm('Publish '+picked.length+' reviewed listings as unclaimed? No invitations will be sent.')) return;
    setBusy(true);
    try {
      const result=await post({action:'save',publish,rows:rows.filter(r=>picked.includes(r.key))});
      setIds(result.ids);
      setRows(rows.filter(r=>!picked.includes(r.key)));setPicked([]);setPage(0);
      setNotice(result.ids.length+(publish?' published':' saved for review')+' with private claim links. '+result.skipped+' skipped.');
      saved(publish?'approved':'pending');
    } catch(e) {setNotice(e instanceof Error?e.message:'Save failed.');}
    finally {setBusy(false);}
  }
  const btn='min-h-11 rounded-lg border px-4 py-2 text-sm font-semibold disabled:opacity-50';
  return <details className="rounded-2xl border bg-white p-4 text-left">
    <summary className="cursor-pointer font-semibold">Import businesses · Colombo and Western Province</summary>
    <form onSubmit={e=>{e.preventDefault();void preview(new FormData(e.currentTarget));}} onChange={reset}>
      <fieldset disabled={busy} className="mt-4 space-y-4">
        <div className="flex flex-wrap gap-4">
          <label>Source<select className="block min-h-11 rounded-lg border p-2" value={source} onChange={e=>setSource(e.target.value)}>
            <option value="osm">OpenStreetMap · live</option><option value="overture">Overture · GeoJSON</option>
          </select></label>
          <label>Search area<select name="radius" defaultValue="5" className="block min-h-11 rounded-lg border p-2">
            {[5,10,25].map(n=><option key={n} value={n}>Colombo · {n} km</option>)}<option value="0">Western Province</option>
          </select></label>
        </div>
        {source==='overture'&&<label className="block text-sm">Overture Places FeatureCollection · up to 3.5 MB. Only supported CDLA sources with Western Province addresses are eligible.
          <input name="file" type="file" required accept=".json,.geojson" className="mt-2 block w-full"/>
        </label>}
        <div className="grid grid-cols-2 gap-2 md:grid-cols-4">{groups.map(g=><label key={g} className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" name="groups" value={g} defaultChecked={g===groups[0]}/>{g}</label>)}</div>
        <button className="ws-button ws-button-primary">{busy?'Working…':'Preview businesses'}</button>
      </fieldset>
    </form>
    <p role="status" className="my-3 text-sm">{notice}</p>
    {!!ids.length&&<details><summary>Open saved listings and claim links</summary><ul>{ids.map((id,i)=><li key={id}><Link className="underline" href={'/admin/discovery-prospects/'+id}>{i+1}. {id}</Link></li>)}</ul></details>}
    {!!rows.length&&<fieldset disabled={busy} className="space-y-3">
      <p className="text-sm">Check each name, area and source. Skip closed or uncertain businesses. Select up to 100 per batch.</p>
      <div className="flex flex-wrap items-center gap-2">
        <button className={btn} disabled={!page} onClick={()=>setPage(page-1)}>Previous</button>
        <span>{page+1} / {Math.ceil(rows.length/50)}</span>
        <button className={btn} disabled={(page+1)*50>=rows.length} onClick={()=>setPage(page+1)}>Next</button>
        <button className={btn} onClick={()=>setPicked([...new Set([...picked,...shown.map(r=>r.key)])].slice(0,100))}>Select page</button>
        <button className={btn} onClick={()=>setPicked([])}>Clear selection</button>
      </div>
      <ul className="max-h-96 divide-y overflow-auto">{shown.map(r=><li key={r.key} className="flex items-center justify-between gap-2 py-3">
        <label className="flex min-w-0 items-center gap-3"><input type="checkbox" checked={picked.includes(r.key)} disabled={picked.length>=100&&!picked.includes(r.key)} onChange={e=>setPicked(e.target.checked?[...picked,r.key]:picked.filter(k=>k!==r.key))}/>
          <span className="break-words">{r.name}<small className="block">{r.group} · {r.area}</small></span></label>
        <a href={sourceOf(r.key)} target="_blank" rel="noreferrer" className="text-sm underline">Source</a>
      </li>)}</ul>
      <div className="flex flex-wrap items-center gap-3"><span>{picked.length} selected</span>
        <button className={btn} disabled={!picked.length} onClick={()=>void save(false)}>Save for review</button>
        <button className="ws-button ws-button-primary" disabled={!picked.length} onClick={()=>void save(true)}>Approve and publish</button>
      </div>
    </fieldset>}
    <p className="mt-3 text-xs"><a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors · ODbL</a> · <a href="https://docs.overturemaps.org/guides/places/">Overture Maps</a></p>
  </details>;
}
