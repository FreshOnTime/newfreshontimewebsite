'use client';
import FollowAlerts from './FollowAlerts';
import Link from 'next/link';
import {usePathname} from 'next/navigation';
import {accountLink} from '@/lib/authNavigation';
import {useEffect,useRef,useState} from 'react';
import {Heart,ArrowUpRight} from 'lucide-react';
import {useAuth} from '@/contexts/AuthContext';
import {authenticatedApiFetch} from '@/lib/api/authenticated-fetch';
import type {FeedEntry} from '@/lib/businessFollowing';

const endpoint='/api/discovery/following';
async function request(owner:string,init:RequestInit={},target?:string){
 const r=await authenticatedApiFetch(endpoint+(target?'?supplierId='+encodeURIComponent(target):''),{cache:'no-store',...init});
 const data=await r.json();if(!r.ok||data.accountId!==owner)throw Error(typeof data.error==='string'?data.error:'Unable to load your following list.');
 return data;
}
export function FollowBusiness({supplierId}:{supplierId:string}){
 const pathname=usePathname();
 const {user,loading}=useAuth(),owner=user?._id||user?.userId||'';
 const [state,setState]=useState<{owner:string;target:string;following:boolean;ready:boolean;error:string}>({owner:'',target:'',following:false,ready:false,error:''});
 const [busy,setBusy]=useState(false);const [revision,retry]=useState(0);
 const active=useRef('');active.current=owner+':'+supplierId;
 const inFlight=useRef(false);
 useEffect(()=>{
  if(!owner||loading)return;
  const controller=new AbortController();const key=owner+':'+supplierId;
  setState({owner,target:supplierId,following:false,ready:false,error:''});
  request(owner,{signal:controller.signal},supplierId).then(data=>{if(!controller.signal.aborted&&active.current===key)setState({owner,target:supplierId,following:!!data.following,ready:true,error:''});}).catch(e=>{if(!controller.signal.aborted&&active.current===key)setState({owner,target:supplierId,following:false,ready:false,error:e.message});});
  return()=>controller.abort();
 },[owner,supplierId,loading,revision]);
 if(loading)return <span className="text-xs text-muted-foreground">Loading…</span>;
 if(!owner)return <Link href={accountLink('/auth/login',pathname)} className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold"><Heart size={16}/> Sign in to follow</Link>;
 const current=state.owner===owner&&state.target===supplierId;
 async function toggle(){
  if(inFlight.current||!current||!state.ready)return;
  inFlight.current=true;setBusy(true);const key=owner+':'+supplierId;
  try{const data=await request(owner,{method:'PUT',body:JSON.stringify({accountId:owner,supplierId,following:!state.following})});if(active.current===key)setState({owner,target:supplierId,following:!!data.following,ready:true,error:''});}
  catch(e){if(active.current===key)setState(s=>({...s,error:e instanceof Error?e.message:'Unable to update follow.'}));}
  finally{inFlight.current=false;setBusy(false);}
 }
 return <span><button type="button" disabled={busy||!current||!state.ready} aria-pressed={current&&state.following} onClick={()=>void toggle()} className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold disabled:opacity-60"><Heart size={16} fill={current&&state.following?'currentColor':'none'}/>{current&&state.following?'Following':'Follow business'}</button>{current&&state.following&&<Link className="ml-2 inline-flex min-h-11 items-center text-sm underline" href="/following">Feed &amp; alerts</Link>}{current&&state.error&&<span role="alert" className="block text-xs">{state.error} <button type="button" onClick={()=>retry(n=>n+1)} className="underline">Retry</button></span>}</span>;
}
type Business={id:string;business:{name:string;makerHandle:string;makerTown:string|null}|null};
type Data={accountId:string;businesses:Business[];feed:FeedEntry[];recommendations?:{id:string;name:string;makerHandle:string|null;makerTown:string|null;reason:string}[]};
export function FollowingFeed(){
 const {user,loading}=useAuth(),owner=user?._id||user?.userId||'';
 const [data,setData]=useState<Data|null>(null);const [kind,setKind]=useState<'All'|'Product'|'Article'|'Batch'>('All');const [error,setError]=useState('');const [busy,setBusy]=useState(false);const [revision,retry]=useState(0);
 const active=useRef(owner);active.current=owner;
 const flight=useRef(false);
 useEffect(()=>{
  if(!owner||loading)return;const controller=new AbortController();
  setData(null);setError('');
  request(owner,{signal:controller.signal}).then(result=>{if(!controller.signal.aborted&&active.current===owner)setData(result);}).catch(e=>{if(!controller.signal.aborted&&active.current===owner)setError(e.message);});
  return()=>controller.abort();
 },[owner,loading,revision]);
 async function unfollow(supplierId:string){
  if(flight.current)return;flight.current=true;setBusy(true);setError('');
  try{await request(owner,{method:'PUT',body:JSON.stringify({accountId:owner,supplierId,following:false})});if(active.current===owner){setData(null);retry(n=>n+1);}}
  catch(e){if(active.current===owner)setError(e instanceof Error?e.message:'Unable to unfollow.');}
  finally{flight.current=false;setBusy(false);}
 }
 if(loading)return <p role="status">Loading your account…</p>;
 if(!owner)return <div className="space-y-3"><p>Follow businesses to discover their latest products, articles and batches.</p><Link className="fp26-action" href={accountLink('/auth/login','/following')}>Sign in to follow businesses</Link><Link className="fp26-textlink ml-4" href="/makers">Explore businesses</Link></div>;
 const current=data?.accountId===owner?data:null;
 return <div className="space-y-8">
 {error&&<p role="alert">{error} <button className="underline" onClick={()=>retry(n=>n+1)} disabled={busy}>Retry</button></p>}
 {!current&&!error&&<p role="status">Loading your following feed…</p>}
 {current&&<>
 <FollowAlerts key={owner} owner={owner}/>
 <section aria-labelledby="following-businesses"><h2 id="following-businesses" className="font-serif text-2xl text-brand-green">Businesses you follow ({current.businesses.length})</h2>
 {current.businesses.length===0?<p className="mt-3">You haven&apos;t followed any businesses yet. <Link className="underline" href="/makers">Find a business</Link></p>:<div className="grid gap-3 mt-4 sm:grid-cols-2 lg:grid-cols-3">{current.businesses.map(b=><article key={b.id} className="border border-border rounded-lg p-4"><h3 className="font-semibold break-words">{b.business?<Link href={'/makers/'+b.business.makerHandle}>{b.business.name}</Link>:'Business currently unavailable'}</h3>{b.business?.makerTown&&<p className="text-sm text-muted-foreground">{b.business.makerTown}</p>}<button disabled={busy} type="button" className="min-h-11 underline text-sm" onClick={()=>void unfollow(b.id)}>Unfollow</button></article>)}</div>}
 </section>
 <section aria-labelledby="following-updates"><h2 id="following-updates" className="font-serif text-2xl text-brand-green">Latest from your favourites</h2><p className="mt-2 text-sm text-muted-foreground">Recent listings, published articles and open batches. Confirm availability directly with each business.</p>
 <div className="mt-4 flex flex-wrap gap-2" aria-label="Filter following updates">{(['All','Product','Article','Batch'] as const).map(k=><button key={k} type="button" aria-pressed={kind===k} onClick={()=>setKind(k)} className={kind===k?'min-h-11 rounded-full bg-[#191c19] px-4 text-[#a9db76]':'min-h-11 rounded-full border border-border px-4'}>{k==='All'?'All updates':k}</button>)}</div>{!current.feed.some(e=>kind==='All'||e.kind===kind)?<p className="mt-4">No matching updates from followed businesses yet.</p>:<div className="grid gap-3 mt-4 sm:grid-cols-2 lg:grid-cols-3">{current.feed.filter(e=>kind==='All'||e.kind===kind).map(entry=><Link key={entry.id} href={entry.href} className="border rounded-lg p-4 block hover:border-brand-green"><p className="text-xs font-semibold text-muted-foreground">{entry.kind} · {entry.business}</p><h3 className="mt-2 text-xl font-serif text-brand-green break-words">{entry.title}</h3>{entry.detail&&<p className="text-sm mt-2">{entry.detail}</p>}<span className="fp26-textlink mt-3">View discovery <ArrowUpRight size={15}/></span></Link>)}</div>}
 </section>{!!current.recommendations?.length&&<section aria-labelledby="recommended-businesses"><h2 id="recommended-businesses" className="font-serif text-2xl text-brand-green">Discover similar businesses</h2><p className="text-sm text-muted-foreground mt-2">Based only on the types and specialities of businesses you explicitly follow. No AI or cross-site tracking.</p><div className="grid gap-3 mt-4 sm:grid-cols-2 lg:grid-cols-3">{current.recommendations.map(b=><article key={b.id} className="border rounded-lg p-4 space-y-2"><h3 className="font-semibold">{b.makerHandle?<Link href={'/makers/'+b.makerHandle}>{b.name}</Link>:b.name}</h3><p className="text-sm">{b.makerTown||'Sri Lanka'}</p><p className="text-xs text-muted-foreground">{b.reason}</p><FollowBusiness supplierId={b.id}/></article>)}</div></section>}</>}
 </div>;
}
