'use client';
import {useEffect,useRef,useState} from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import {X,Mail,ArrowUpRight} from 'lucide-react';
import Link from 'next/link';
import NewsletterSignup from './NewsletterSignup';
import {WELCOME_STORAGE_KEY,WELCOME_DELAY_MS,DISMISS_DAYS,REQUEST_DAYS,welcomeSuppressed,welcomeUntil} from '@/lib/newsletterWelcome';

export default function NewsletterWelcome(){
 const [open,setOpen]=useState(false);
 const [requested,setRequested]=useState(false);
 const previousFocus=useRef<HTMLElement|null>(null);
 const closeRef=useRef<HTMLButtonElement>(null);
 function remember(days:number){try{localStorage.setItem(WELCOME_STORAGE_KEY,welcomeUntil(days));}catch{/* Do not block a visitor if storage is disabled. */}}
 useEffect(()=>{
  try{if(welcomeSuppressed(localStorage.getItem(WELCOME_STORAGE_KEY)))return;}catch{return;}
  const timer=window.setTimeout(()=>{
   if(document.visibilityState!=='visible'||document.querySelector('[role="dialog"],[role="alertdialog"]'))return;
   const active=document.activeElement;
   if(active instanceof HTMLElement&&active!==document.body&&active!==document.documentElement)return;
   previousFocus.current=active instanceof HTMLElement?active:null;
   try{if(welcomeSuppressed(localStorage.getItem(WELCOME_STORAGE_KEY)))return;}catch{return;}
   setOpen(true);
  },WELCOME_DELAY_MS);
  return()=>window.clearTimeout(timer);
 },[]);
 function dismiss(){remember(requested?REQUEST_DAYS:DISMISS_DAYS);setOpen(false);}
 function success(){remember(REQUEST_DAYS);setRequested(true);}
 return <Dialog.Root open={open} onOpenChange={next=>{if(!next)dismiss();}}><Dialog.Portal><Dialog.Overlay className="fixed inset-0 z-[110] bg-black/60"/><Dialog.Content onOpenAutoFocus={e=>{e.preventDefault();closeRef.current?.focus();}} onCloseAutoFocus={e=>{e.preventDefault();if(previousFocus.current&&previousFocus.current!==document.body&&previousFocus.current.isConnected)previousFocus.current.focus();else{const main=document.getElementById('main-content');if(main){main.setAttribute('tabindex','-1');main.focus({preventScroll:true});}}}} className="fixed left-1/2 top-1/2 z-[111] max-h-[85dvh] w-[calc(100%-2rem)] max-w-[530px] -translate-x-1/2 -translate-y-1/2 overflow-y-auto overscroll-contain rounded-[1.5rem] border border-white/15 bg-fp-charcoal p-6 text-fp-on-dark shadow-2xl sm:p-9">
 <Dialog.Close ref={closeRef} aria-label="Close newsletter invitation" className="absolute right-3 top-3 flex size-11 items-center justify-center rounded-full text-fp-on-dark-muted hover:bg-fp-charcoal-raised focus-visible:outline focus-visible:outline-2 focus-visible:outline-fp-leaf"><X size={21} aria-hidden="true"/></Dialog.Close>
 <div className="mb-5 flex size-12 items-center justify-center rounded-2xl bg-fp-leaf-hover text-fp-charcoal"><Mail size={24} aria-hidden="true"/></div>
 <p className="text-xs font-semibold uppercase tracking-[.16em] text-fp-leaf">FreshPick / The Good Food Edit</p>
 <Dialog.Title className="mt-3 font-heading text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">A little more good food in your inbox.</Dialog.Title>
 <Dialog.Description className="mt-3 text-sm leading-6 text-fp-on-dark-muted">A free weekly edit of Sri Lankan food discoveries, local businesses, seasonal traditions, events, home gardening and cooking ideas.</Dialog.Description>
 <div className="my-5 flex flex-wrap gap-2 text-xs text-fp-on-dark-muted">{['New food finds','Local food events','Grow & cook'].map(label=><span key={label} className="rounded-full border border-white/20 px-3 py-2">{label}</span>)}</div>
 <NewsletterSignup source="popup" onRequested={success}/>
 <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/15 pt-3"><button type="button" onClick={dismiss} className="min-h-11 text-sm text-fp-on-dark-muted underline underline-offset-4">{requested?'Continue exploring':'Maybe later'}</button><Link href="/newsletter" onClick={dismiss} className="inline-flex min-h-11 items-center gap-1 text-sm text-fp-leaf hover:underline">About the newsletter <ArrowUpRight size={14} aria-hidden="true"/></Link></div>
 <p className="mt-2 text-xs leading-5 text-fp-on-dark-muted">Confirm by email to subscribe. Unsubscribe whenever you like. <Link href="/privacy" onClick={dismiss} className="underline">Privacy policy</Link>.</p>
 </Dialog.Content></Dialog.Portal></Dialog.Root>;
}
