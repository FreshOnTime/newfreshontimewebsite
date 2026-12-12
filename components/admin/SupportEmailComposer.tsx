'use client';
import {useRef,useState} from 'react';
import {authenticatedApiFetch} from '@/lib/api/authenticated-fetch';
export default function SupportEmailComposer({enquiryId,recipientId,recipientEmail,initialSubject=''}:{enquiryId?:string;recipientId?:string;recipientEmail:string;initialSubject?:string}){
 const [subject,setSubject]=useState(initialSubject.slice(0,200)),[content,setContent]=useState(''),[confirmed,setConfirmed]=useState(false),[busy,setBusy]=useState(false),[feedback,setFeedback]=useState(''),[error,setError]=useState(false);
 const lock=useRef(false),intent=useRef<{key:string;id:string}|null>(null);
 async function send(e:React.FormEvent){e.preventDefault();if(lock.current||!confirmed)return;lock.current=true;setBusy(true);setError(false);setFeedback('');
 try{const key=JSON.stringify([enquiryId,recipientId,recipientEmail,subject.trim(),content.trim()]);if(intent.current?.key!==key)intent.current={key,id:crypto.randomUUID()};
 const response=await authenticatedApiFetch('/api/admin/support-email',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({enquiryId,recipientId,expectedEmail:recipientEmail,subject,content,confirmed,submissionId:intent.current.id})});
 const data=await response.json();if(!response.ok)throw Error(data.error||'Unable to queue email.');
 setFeedback(data.status==='sent'?'Email accepted by the delivery provider.':data.status==='failed'?'Delivery failed. Inspect the email queue before sending a new message.':'Email queued; delivery is not yet confirmed.');
 setConfirmed(false);
 }catch(e){setError(true);setFeedback(e instanceof Error?e.message:'Unable to send email.');}finally{lock.current=false;setBusy(false);}}
 return <form onSubmit={send} className="mt-4 grid gap-3 rounded-xl border p-4"><p className="text-sm break-all">To: <strong>{recipientEmail}</strong></p><fieldset disabled={busy} className="grid min-w-0 gap-3"><legend className="sr-only">Compose email</legend><label className="grid gap-1 text-sm">Subject<input required maxLength={200} value={subject} onChange={e=>{setSubject(e.target.value);setConfirmed(false)}} className="rounded-md border bg-background p-3"/></label><label className="grid gap-1 text-sm">Email message<textarea required maxLength={5000} rows={6} value={content} onChange={e=>{setContent(e.target.value);setConfirmed(false)}} className="rounded-md border bg-background p-3"/></label><label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/> Confirm recipient and message before sending.</label></fieldset><button type="submit" disabled={busy||!confirmed||!subject.trim()||!content.trim()} className="min-h-11 rounded-md bg-brand-green-deep px-4 text-white disabled:opacity-50">{busy?'Submitting…':'Send support email'}</button>{feedback&&<p role={error?'alert':'status'} className="text-sm">{feedback}</p>}</form>
}
