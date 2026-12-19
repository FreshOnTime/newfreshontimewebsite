'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { authenticatedApiFetch } from '@/lib/api/authenticated-fetch';
import { readWorkspace } from '@/lib/api/workspace-read';
import { enquiryStatusLabels, type EnquiryStatus } from '@/lib/contactEnquiries';

type Receipt = {reference:string;status:EnquiryStatus;createdAt:string};
const endpoint='/api/profile/privacy';

export default function PrivacyRequest({accountId}:{accountId:string}) {
  const [request,setRequest]=useState<Receipt|null>();
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  const [retry,setRetry]=useState(0);
  useEffect(()=>{
    const controller=new AbortController();
    readWorkspace<{request:Receipt|null}>(endpoint,controller.signal)
      .then(data=>{if(!controller.signal.aborted)setRequest(data.request);})
      .catch(()=>{if(!controller.signal.aborted)setError('Could not load your request.');});
    return ()=>controller.abort();
  },[retry]);
  async function submit(){
    setBusy(true);
    setError('');
    try {
      const response=await authenticatedApiFetch(endpoint,{method:'POST',body:JSON.stringify({accountId,confirm:true})});
      const result=await response.json();
      if(!response.ok)throw new Error(result.error);
      setRequest(result.request);
    } catch(e){setError(e instanceof Error ? e.message : 'Please retry.');}
    finally{setBusy(false);}
  }
  return <details className="ws-panel space-y-3" id="account-privacy">
    <summary className="cursor-pointer font-semibold">Request account data deletion</summary>
    <p className="text-sm">FreshPick will review your request, verify your identity and explain any records it must keep. Your account stays active during review.</p>
    {request && <p role="status">{request.reference} · {enquiryStatusLabels[request.status]} · {new Date(request.createdAt).toLocaleDateString('en-GB')}</p>}
    {request===null && <form className="space-y-3" onSubmit={e=>{e.preventDefault();void submit();}}>
      <label className="flex gap-2 text-sm"><input required type="checkbox"/>I want FreshPick to review deletion of my account data.</label>
      <button disabled={busy} className="ws-button ws-button-outline">{busy?'Submitting…':'Send deletion request'}</button>
    </form>}
    {error && <p role="alert">{error} {request===undefined && <button onClick={()=>{setError('');setRetry(n=>n+1);}}>Retry</button>}</p>}
    <Link href="/contact?source=support" className="block underline">Contact support</Link>
  </details>;
}
