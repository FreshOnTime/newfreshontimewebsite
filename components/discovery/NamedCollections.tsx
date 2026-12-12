'use client';
import {useEffect,useRef,useState,type FormEvent} from 'react';
import Link from 'next/link';
import {useAuth} from '@/contexts/AuthContext';
import {authenticatedApiFetch} from '@/lib/api/authenticated-fetch';
import type {Pick} from '@/lib/savedDiscovery';
type Collection={id:string;title:string;hrefs:string[];shareToken:string|null;updatedAt:string};
type Data={accountId:string;collections:Collection[]};
export default function NamedCollections({picks}:{picks:Pick[]}){
 const {user,loading}=useAuth(),owner=user?._id||user?.userId||'';
 const [data,setData]=useState<Data|null>(null),[revision,setRevision]=useState(0),[busy,setBusy]=useState(false),[notice,setNotice]=useState(''),[editing,setEditing]=useState<Collection|null>(null);
 const [title,setTitle]=useState(''),[selected,setSelected]=useState<string[]>([]);
 const active=useRef(owner),lock=useRef(false);active.current=owner;
 useEffect(()=>{setEditing(null);setTitle('');setSelected([]);setNotice('');},[owner]);
 useEffect(()=>{if(!owner||loading)return;const controller=new AbortController();setData(null);
  authenticatedApiFetch('/api/discovery/collections',{cache:'no-store',signal:controller.signal}).then(async r=>{const d=await r.json();if(!r.ok||d.accountId!==owner)throw Error(d.error||'Collections unavailable.');if(!controller.signal.aborted&&active.current===owner)setData(d);}).catch(e=>{if(!controller.signal.aborted&&active.current===owner)setNotice(e.message);});return()=>controller.abort();
 },[owner,loading,revision]);
 const current=data?.accountId===owner?data:null;
 if(!owner||loading)return null;
 async function write(action:Record<string,unknown>){if(lock.current)return false;lock.current=true;setBusy(true);setNotice('');
  try{const r=await authenticatedApiFetch('/api/discovery/collections',{method:'POST',body:JSON.stringify({...action,accountId:owner})});const d=await r.json();if(!r.ok)throw Error(d.error||'Unable to save.');if(active.current===owner){setRevision(n=>n+1);setNotice('Changes saved.');return true;}return false;}
  catch(e){if(active.current===owner)setNotice(e instanceof Error?e.message:'Unable to save.');return false;}finally{lock.current=false;setBusy(false);}
 }
 function edit(c:Collection|null){setEditing(c);setTitle(c?.title||'');setSelected((c?.hrefs||[]).filter(h=>picks.some(p=>p.href===h)));}
 async function save(e:FormEvent){e.preventDefault();if(await write({action:editing?'update':'create',...(editing?{id:editing.id,version:editing.updatedAt}:{}),title,hrefs:selected}))edit(null);}
 return <section className="border rounded-xl p-5 space-y-4"><h2 className="font-serif text-2xl">Your food collections</h2><p className="text-sm">Organize saved discoveries. Collections are private by default. Anyone with the link can see the title, public businesses, products, places, Atlas dishes and breakfast stops. Signed-in members can vote. Editing or disabling sharing revokes the link and resets votes.</p>{notice&&<p role="status" className="text-sm break-words">{notice}</p>}{!current?<button className="underline" type="button" onClick={()=>setRevision(n=>n+1)}>Reload collections</button>:<>
 <form onSubmit={save} className="space-y-3"><label className="block text-sm">{editing?'Edit collection':'New collection name'}<input value={title} onChange={e=>setTitle(e.target.value)} className="block border rounded-lg p-2 w-full mt-1" required maxLength={80}/></label><fieldset disabled={busy} className="max-h-56 overflow-auto space-y-2"><legend>Choose saved discoveries ({selected.length}/50)</legend>{picks.map(p=><label key={p.href} className="flex items-start gap-2 text-sm"><input type="checkbox" checked={selected.includes(p.href)} disabled={!selected.includes(p.href)&&selected.length>=50} onChange={e=>setSelected(ids=>e.target.checked?[...ids,p.href]:ids.filter(h=>h!==p.href))}/><span>{p.title}</span></label>)}</fieldset><button className="border rounded-lg px-4 py-2" disabled={busy} type="submit">{editing?'Save changes':'Create private collection'}</button>{editing&&<button type="button" className="underline ml-3" onClick={()=>edit(null)}>Cancel edit</button>}</form>
 <div className="grid gap-3 sm:grid-cols-2">{current.collections.map(c=><article key={c.id} className="border rounded-lg p-4 space-y-2"><h3 className="font-semibold break-words">{c.title}</h3><p className="text-sm">{c.hrefs.length} picks · {c.shareToken?'Link sharing enabled':'Private'}</p><ul className="text-sm space-y-1">{c.hrefs.map(h=>{const p=picks.find(p=>p.href===h);return p?<li key={h}><Link href={h} className="underline">{p.title}</Link></li>:<li key={h}>Previously saved item</li>})}</ul><div className="flex flex-wrap gap-3 text-sm"><button type="button" disabled={busy} className="underline" onClick={()=>edit(c)}>Edit</button><button type="button" disabled={busy} className="underline" onClick={()=>void write({action:'share',id:c.id,version:c.updatedAt,enabled:!c.shareToken})}>{c.shareToken?'Disable sharing':'Enable link sharing'}</button>{c.shareToken&&<Link className="underline" href={'/collections/'+c.shareToken}>Open shared collection</Link>}{c.shareToken&&<button type="button" className="underline" onClick={async()=>{try{await navigator.clipboard.writeText(location.origin+'/collections/'+c.shareToken);setNotice('Voting link copied.');}catch{setNotice('Open the shared collection and copy its address.');}}}>Copy voting link</button>}<button type="button" className="underline" disabled={busy} onClick={()=>{if(window.confirm('Delete this collection and revoke its link?'))void write({action:'delete',id:c.id,version:c.updatedAt});}}>Delete</button></div></article>)}</div>
 </>}</section>;
}
