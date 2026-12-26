'use client';

import {trackAcquisition} from '@/lib/acquisitionAnalytics';
import Link from 'next/link';
import {createContext,useContext,useEffect,useRef,useState,useSyncExternalStore,useCallback,type ReactNode} from 'react';
import { PageBand } from '@/components/makers/Edition';
import { Heart } from 'lucide-react';
import NamedCollections from '@/components/discovery/NamedCollections';
import SavedBusinesses,{isBusinessPick} from '@/components/listings/SavedBusinesses';
import {useAuth} from '@/contexts/AuthContext';
import {authenticatedApiFetch} from '@/lib/api/authenticated-fetch';
import {readLocalPicks,savedPick,MAX_SAVED,IMPORT_LIMIT,type Pick} from '@/lib/savedDiscovery';
import EmptyResults from '@/components/listings/EmptyResults';

const key='freshpick:saved-maker-picks';
function subscribe(update:()=>void){
 window.addEventListener('storage',update);window.addEventListener(key,update);
 return()=>{window.removeEventListener('storage',update);window.removeEventListener(key,update);};
}
function snapshot(){try{return localStorage.getItem(key)||'[]';}catch{return '[]';}}
const serverSnapshot=()=> '[]';
type State={picks:Pick[];ready:boolean;busy:boolean;error:string;account:boolean;guest:Pick[];toggle:(pick:Pick)=>Promise<void>;importGuest:()=>Promise<void>;reload:()=>void};
const Context=createContext<State|undefined>(undefined);
type Remote={owner:string;items:Pick[];ready:boolean;error:string};
export function SavedPicksProvider({children}:{children:ReactNode}){
 const {user,loading}=useAuth();
 const owner=user?._id||user?.userId||'';
 const guest=readLocalPicks(useSyncExternalStore(subscribe,snapshot,serverSnapshot));
 const [remote,setRemote]=useState<Remote>({owner:'',items:[],ready:false,error:''});
 const [busyOwner,setBusyOwner]=useState('');
 const [revision,setRevision]=useState(0);
 const active=useRef(owner);active.current=owner;
 const writeInFlight=useRef(false);
 const generation=useRef(0);
 const reload=useCallback(()=>setRevision(n=>n+1),[]);
 useEffect(()=>{
  if(loading||!owner)return;
  const controller=new AbortController();const version=++generation.current;
  setRemote({owner,items:[],ready:false,error:''});
  authenticatedApiFetch('/api/discovery/saved',{cache:'no-store',signal:controller.signal})
   .then(async r=>{const data=await r.json();if(!r.ok||data.accountId!==owner)throw Error('Saved picks are temporarily unavailable.');return readLocalPicks(JSON.stringify(data.picks));})
   .then(items=>{if(!controller.signal.aborted&&active.current===owner&&generation.current===version)setRemote({owner,items,ready:true,error:''});})
   .catch(()=>{if(!controller.signal.aborted&&active.current===owner&&generation.current===version)setRemote({owner,items:[],ready:false,error:'Saved picks are temporarily unavailable.'});});
  return()=>controller.abort();
 },[owner,loading,revision]);
 const ready=!loading&&(!owner||(remote.owner===owner&&remote.ready));
 const items=loading?[]:owner?(remote.owner===owner?remote.items:[]):guest;
 const error=owner&&remote.owner===owner?remote.error:'';
 async function write(input:{action:string;[key:string]:unknown}){
  if(!owner||!ready||writeInFlight.current)return;
  writeInFlight.current=true;setBusyOwner(owner);const version=++generation.current;
  try{
   const r=await authenticatedApiFetch('/api/discovery/saved',{method:'PUT',body:JSON.stringify({...input,accountId:owner})});
   const data=await r.json();if(!r.ok||data.accountId!==owner)throw Error(data.error||'Unable to save your changes.');
   if(input.action==='save')trackAcquisition('pick_saved');
   if(active.current===owner&&generation.current===version)setRemote({owner,items:readLocalPicks(JSON.stringify(data.picks)),ready:true,error:''});
  }catch(e){if(active.current===owner&&generation.current===version)setRemote(old=>({...old,error:e instanceof Error?e.message:'Unable to save your changes.'}));}
  finally{writeInFlight.current=false;setBusyOwner('');}
 }
 async function toggle(pick:Pick){
  if(!ready)return;
  const parsed=savedPick.safeParse(pick);if(!parsed.success)throw Error('This pick cannot be saved.');
  if(owner){await write(items.some(p=>p.href===pick.href)?{action:'remove',href:pick.href}:{action:'save',pick:parsed.data});return;}
  const current=readLocalPicks(snapshot());const exists=current.some(p=>p.href===pick.href);
  if(!exists&&current.length>=MAX_SAVED)throw Error('Your collection is full.');
  localStorage.setItem(key,JSON.stringify(exists?current.filter(p=>p.href!==pick.href):[parsed.data,...current]));window.dispatchEvent(new Event(key));
  if(!exists)trackAcquisition('pick_saved');
 }
 async function importGuest(){const known=new Set(items.map(p=>p.href));const picks=guest.filter(p=>!known.has(p.href)).slice(0,IMPORT_LIMIT);if(picks.length)await write({action:'import',picks});}
 return <Context.Provider value={{picks:items,ready,busy:!!busyOwner,error,account:!!owner,guest,toggle,importGuest,reload}}>{children}</Context.Provider>;
}
function useSavedContext(){const value=useContext(Context);if(!value)throw Error('SavedPicksProvider required');return value;}
export function useSavedPicks(){return useSavedContext().picks;}
export function useSavedPicksStatus(){return useSavedContext();}
// `className` is kept out of the saved record, whose schema rejects unknown keys.
export function SavePick({className,...pick}:Pick&{className?:string}){
 const state=useSavedContext();const saved=state.picks.some(p=>p.href===pick.href);const [error,setError]=useState('');
 return <span><button type="button" disabled={!state.ready||state.busy} onClick={()=>{setError('');void state.toggle(pick).catch(e=>setError(e instanceof Error?e.message:'Unable to save.'));}} aria-pressed={saved} aria-label={saved?'Remove from saved':'Save to favourites'} title={saved?'Remove from saved':'Save to favourites'} className={className??"inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border border-fp-line bg-white text-fp-charcoal hover:bg-fp-canvas disabled:opacity-60"}><Heart size={20} fill={saved?'currentColor':'none'} aria-hidden="true"/></button>{(error||state.error)&&<span role="alert" className="block text-xs text-muted-foreground">{error||state.error}</span>}</span>;
}
function SharePick({pick}:{pick:Pick}){const [notice,setNotice]=useState('');async function share(){try{const url=new URL(pick.href,window.location.origin);if(url.origin!==window.location.origin)throw Error('Invalid link');if(navigator.share){await navigator.share({title:pick.title,url:url.href});setNotice('Shared.');}else{await navigator.clipboard.writeText(url.href);setNotice('Link copied.');}}catch(e){if(e instanceof Error&&e.name==='AbortError')return;setNotice('Unable to share. Open the public page and copy its address.');}}return <span><button type="button" className="inline-flex min-h-11 items-center text-sm underline" onClick={()=>void share()}>Share link</button>{notice&&<span role="status" className="block text-xs">{notice}</span>}</span>;}
const entry=(p:Pick)=><article key={p.href}><Link href={p.href}><span className="fp-kicker">{p.kind}</span><h2>{p.title}</h2></Link><div className="flex flex-wrap gap-3"><SavePick {...p}/><SharePick pick={p}/></div></article>;
export function SavedPicks(){
 const state=useSavedContext();const entries=state.picks;const known=new Set(entries.map(p=>p.href));const importCount=state.guest.filter(p=>!known.has(p.href)).length;
 return <>
 <PageBand title="Your saved picks." intro={state.account?'Your collection follows your account across devices.':'Keep your favourite food discoveries in this browser, or sign in to sync them.'}/>
 <div className="editorial-wrap py-8 space-y-4">
 {state.error&&<div role="alert" className="border p-3">{state.error} <button type="button" className="underline" disabled={state.busy} onClick={state.reload}>Retry</button></div>}
 {!state.ready&&!state.error&&<p role="status">Loading your saved picks…</p>}
 {state.ready&&state.account&&importCount>0&&<div className="border p-4 space-y-2"><p>{importCount} pick(s) saved in this browser are not yet in your account. Only import them if they belong to you.</p><button type="button" className="maker-button" disabled={state.busy} onClick={()=>void state.importGuest()}>Import browser picks</button><p className="text-xs text-muted-foreground">Copies up to 100 at a time; browser picks remain on this device.</p></div>}
 {state.ready&&!state.account&&<Link className="fp26-textlink" href="/auth/login?redirect=/saved">Sign in to sync your collection</Link>}
 {state.ready&&state.account&&<NamedCollections picks={entries}/>}
 {state.ready&&entries.length>0&&<>
  {entries.some(isBusinessPick)&&<section aria-labelledby="saved-businesses" className="space-y-3"><h2 id="saved-businesses" className="editorial-title">Saved businesses</h2><SavedBusinesses picks={entries.filter(isBusinessPick)} entry={entry} actions={p=><SharePick pick={p}/>}/></section>}
  {entries.some(p=>!isBusinessPick(p))&&<section aria-labelledby="saved-other" className="space-y-3"><h2 id="saved-other" className="editorial-title">Saved food and reading</h2><div className="fp-saved-list">{entries.filter(p=>!isBusinessPick(p)).map(entry)}</div></section>}
 </>}
 {state.ready&&!entries.length&&<EmptyResults title="Start your collection." actions={[{label:'Discover businesses',href:'/discover'},{label:'Explore the journal',href:'/stories'}]}>Tap the heart on a business, product or article and you’ll find it here.</EmptyResults>}
 </div></>;
}
