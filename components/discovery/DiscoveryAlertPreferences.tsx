'use client';
import {useEffect,useRef,useState} from 'react';
import {useAuth} from '@/contexts/AuthContext';
import {authenticatedApiFetch} from '@/lib/api/authenticated-fetch';
import {alertKeys,defaultPreferences,type Preferences} from '@/lib/discoveryAlertPreferences';

const endpoint='/api/discovery/alerts/preferences';
const labels={products:'New food products',articles:'New business articles',batches:'New limited-batch drops',digest:'Weekly email digest'};
type State={owner:string;preferences:Preferences;ready:boolean;error:string};
export function DiscoveryAlertPreferences(){
 const {user,loading}=useAuth(),owner=user?._id||user?.userId||'';
 const [state,setState]=useState<State>({owner:'',preferences:defaultPreferences,ready:false,error:''});
 const [busy,setBusy]=useState(false),[saved,setSaved]=useState(false),[revision,retry]=useState(0);
 const active=useRef(owner);active.current=owner;
 const lock=useRef(false);
 useEffect(()=>{
  if(!owner||loading)return;const controller=new AbortController();
  setState({owner,preferences:defaultPreferences,ready:false,error:''});setSaved(false);
  authenticatedApiFetch(endpoint,{cache:'no-store',signal:controller.signal}).then(async r=>{const data=await r.json();if(!r.ok||data.accountId!==owner)throw Error('Preferences unavailable.');return data.preferences as Preferences;})
  .then(preferences=>{if(!controller.signal.aborted&&active.current===owner)setState({owner,preferences,ready:true,error:''});})
  .catch(()=>{if(!controller.signal.aborted&&active.current===owner)setState({owner,preferences:defaultPreferences,ready:false,error:'Preferences are temporarily unavailable.'});});
  return()=>controller.abort();
 },[owner,loading,revision]);
 if(!owner||loading)return null;
 const current=state.owner===owner;
 async function save(){
  if(lock.current||!current||!state.ready)return;lock.current=true;setBusy(true);setSaved(false);
  try{
   const r=await authenticatedApiFetch(endpoint,{method:'PUT',body:JSON.stringify({accountId:owner,preferences:state.preferences})});const data=await r.json();
   if(!r.ok||data.accountId!==owner)throw Error(data.error||'Unable to save preferences.');
   if(active.current===owner){setState({owner,preferences:data.preferences,ready:true,error:''});setSaved(true);}
  }catch(e){if(active.current===owner)setState(s=>({...s,error:e instanceof Error?e.message:'Unable to save preferences.'}));}
  finally{lock.current=false;setBusy(false);}
 }
 return <section className="rounded-xl border border-border p-5 mb-5" aria-labelledby="discovery-alert-title">
 <h2 id="discovery-alert-title" className="text-xl font-semibold">Discovery alerts</h2>
 <p className="text-sm text-muted-foreground mt-2">Choose updates from businesses you follow. Alerts appear here when you open or refresh notifications. Email digests are optional and require a verified email. Delivery depends on the scheduled worker. No push messages are sent.</p>
 {current&&state.error&&<p role="alert" className="text-sm mt-3">{state.error} <button className="underline" disabled={busy} onClick={()=>retry(n=>n+1)}>Reload</button></p>}
 {!current||!state.ready?<p role="status" className="mt-3 text-sm">{current&&state.error?'Preferences unavailable':'Loading preferences…'}</p>:<>
 <fieldset className="mt-4 space-y-2" disabled={busy}><legend className="text-sm font-semibold mb-2">Discovery updates</legend>{alertKeys.map(key=><label key={key} className="flex items-center gap-3 min-h-11"><input type="checkbox" checked={state.preferences[key]} onChange={e=>{setSaved(false);setState(s=>({...s,preferences:{...s.preferences,[key]:e.target.checked}}));}}/>{labels[key]}</label>)}</fieldset>
 <button type="button" className="ws-button ws-button-primary mt-3" disabled={busy} onClick={()=>void save()}>{busy?'Saving…':'Save alert preferences'}</button>
 {saved&&<p role="status" className="text-sm mt-2">Preferences saved.</p>}
 </>}
 </section>;
}
