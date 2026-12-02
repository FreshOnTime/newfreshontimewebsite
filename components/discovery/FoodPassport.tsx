'use client';
import {useEffect,useState} from 'react';
import Link from 'next/link';
import {useAuth} from '@/contexts/AuthContext';
type Entry={href:string;title:string;date:string};
function read(key:string):Entry[]{try{const raw:unknown=JSON.parse(localStorage.getItem(key)||'[]');if(!Array.isArray(raw))return [];return raw.filter((v):v is Entry=>v&&typeof v.href==='string'&&/^\/makers\/[a-zA-Z0-9_-]+(?:\/items\/[a-zA-Z0-9_-]+)?$/.test(v.href)&&typeof v.title==='string'&&typeof v.date==='string').slice(0,200);}catch{return [];}}
function usePassport(){
 const {user,loading}=useAuth();const owner=user?._id||user?.userId||'guest';const key='freshpick:passport:'+owner;
 const [state,setState]=useState<{key:string;entries:Entry[]}>({key:'',entries:[]});const [error,setError]=useState('');
 useEffect(()=>{if(loading)return;const refresh=()=>setState({key,entries:read(key)});refresh();setError('');window.addEventListener('storage',refresh);window.addEventListener('freshpick:passport',refresh);return()=>{window.removeEventListener('storage',refresh);window.removeEventListener('freshpick:passport',refresh);};},[key,loading]);
 const ready=!loading&&state.key===key;
 function toggle(href:string,title:string){if(!ready||!/^\/makers\/[a-zA-Z0-9_-]+(?:\/items\/[a-zA-Z0-9_-]+)?$/.test(href))return;try{const current=read(key),next=current.some(e=>e.href===href)?current.filter(e=>e.href!==href):[{href,title:title.slice(0,150),date:new Date().toISOString()},...current].slice(0,200);localStorage.setItem(key,JSON.stringify(next));setState({key,entries:next});setError('');window.dispatchEvent(new Event('freshpick:passport'));}catch{setError('Unable to save on this device.');}}
 return {ready,entries:ready?state.entries:[],toggle,error};
}
export function TriedButton({href,title}:{href:string;title:string}){const p=usePassport(),tried=p.entries.some(e=>e.href===href);return <span><button className="inline-flex min-h-11 items-center rounded-full border border-border px-4 text-sm font-semibold" type="button" disabled={!p.ready} aria-pressed={tried} onClick={()=>p.toggle(href,title)}>{tried?'✓ Tried':'Mark as tried'}</button>{p.error&&<span role="alert" className="block text-sm">{p.error}</span>}</span>;}
export function PassportList(){const p=usePassport();return <div className="space-y-4">{p.error&&<p role="alert">{p.error}</p>}{!p.ready?<p role="status">Loading your passport…</p>:!p.entries.length?<p>No entries yet. Mark a business as tried on its public profile to start. <Link href="/makers" className="underline">Discover businesses</Link>.</p>:<ul className="grid gap-3 sm:grid-cols-2">{p.entries.map(e=><li key={e.href} className="rounded-xl border border-border p-4"><Link className="font-semibold underline" href={e.href}>{e.title}</Link><p className="text-sm text-muted-foreground">Marked tried {e.date.slice(0,10)}</p><button type="button" className="min-h-11 underline text-sm" onClick={()=>p.toggle(e.href,e.title)}>Remove</button></li>)}</ul>}</div>;}
