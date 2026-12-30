'use client';

import { useEffect, useState, useRef, type FormEvent } from 'react';
import {ResumePreview} from './BusinessPreview';
import Link from 'next/link';
import Image from 'next/image';
import {ArrowRight,ArrowLeft,CheckCircle,Utensils,Coffee,CakeSlice,Package,CookingPot,ShoppingBasket,Sprout,ChefHat,Truck,Store,Armchair,Shirt,Flower2,Gift,Palette} from 'lucide-react';
import { useRouter,useSearchParams } from 'next/navigation';
import {foodSpecialties as businessSpecialties,type BusinessSpecialty} from '@/lib/businessSpecialties';
import { suggestionsFor,canonicalSpecialties,offeringSchema,isBusinessApplicant,offeringsFromSpecialties,type Offering } from '@/lib/businessOnboarding';
import { specialtyLabels } from '@/lib/businessSpecialties';
import {selectableBusinessTypes,businessTypeLabels,businessTypeDetails,type BusinessType} from '@/lib/businessTypes';
import {offeringModels,offeringModelLabels,offeringModelHints,type OfferingModel} from '@/lib/offeringModel';
import { normalizeSriLankanPhone } from '@/lib/utils/validation';
import { useAuth } from '@/contexts/AuthContext';
import {trackAcquisition} from '@/lib/acquisitionAnalytics';
import {trackEvent} from '@/lib/analytics';
import { authenticatedApiFetch } from '@/lib/api/authenticated-fetch';

const typeCopy: Record<BusinessType,{description:string;name:string;town:string;image:string;alt:string}> = {
  restaurant:{description:'Help diners discover your restaurant, menu, signature dishes and location.',name:'Restaurant name',town:'Restaurant town',image:'/images/editorial/dining.webp',alt:'Dining tables in a restaurant'},
  cafe:{description:'Introduce your café, coffee, drinks and signature dishes to people looking for their next favourite spot.',name:'Café name',town:'Café town',image:'/images/editorial/tea.webp',alt:'Milk tea and biscuits'},
  bakery:{description:'Showcase cakes, breads, pastries and custom bakes so customers can discover your creations.',name:'Bakery name',town:'Bakery town',image:'/images/editorial/fish-buns.webp',alt:'Tray of golden Sri Lankan fish buns with one split open'},
  maker:{description:'Introduce your handmade products, tell your story and connect directly with customers.',name:'Business name',town:'Town or base',image:'/images/editorial/sweet-plate.webp',alt:'Kokis, kalu dodol and kavum with tea'},
  caterer:{description:'Showcase your catering menus, event services and the area you serve.',name:'Catering business name',town:'Service base town',image:'/images/editorial/gathering.webp',alt:'A table set for a catered celebration'},
  food_brand:{description:'Introduce your food brand, ingredients and product range to interested customers.',name:'Brand name',town:'Business base town',image:'/images/home/market-pantry.webp',alt:'Lentils, coconut and spices'},
  gift_creator:{description:'Showcase your food hampers, celebration gifts and custom creations.',name:'Gift business name',town:'Business base town',image:'/images/editorial/sweet-plate.webp',alt:'Kokis, kalu dodol and kavum with tea'},
  grocery:{description:'Showcase groceries and speciality ingredients from your store and help shoppers contact you directly.',name:'Store name',town:'Store town',image:'/images/editorial/pantry.webp',alt:'Bowls of lentils, rice and spices with cinnamon and curry leaves'},
  farm:{description:'Help shoppers discover your farm, fresh produce and seasonal availability.',name:'Farm or grower name',town:'Farm town',image:'/images/editorial/fruit.webp',alt:'Papaya, bananas, mangoes and rambutan'},
  mobile_food:{description:'Showcase your mobile food menu and share serving stops through FreshPick Live after approval.',name:'Food truck or pop-up name',town:'Base town',image:'/images/editorial/truck.webp',alt:'A green food truck'},
  home_living:{description:"Showcase homeware, ceramics and décor.",name:"Business name",town:'Business base town',image:'',alt:''},
  fashion:{description:"Introduce your clothing, jewellery and accessories.",name:"Brand name",town:'Business base town',image:'',alt:''},
  beauty_wellness:{description:"Showcase your personal care and wellness products.",name:"Brand name",town:'Business base town',image:'',alt:''},
  lifestyle_brand:{description:"Introduce your brand and its product range.",name:"Brand name",town:'Business base town',image:'',alt:''},
  gift_business:{description:"Showcase gifts, flowers and personalised creations.",name:"Business name",town:'Business base town',image:'',alt:''},
  retailer:{description:"Show customers the products available from your shop.",name:"Store name",town:'Business base town',image:'',alt:''},
  experience:{description:"Introduce your workshops and local experiences.",name:"Business name",town:'Business base town',image:'',alt:''},
  other:{description:'Introduce your independent food business and help customers find your offerings.',name:'Business name',town:'Business town',image:'/images/editorial/egg-hopper.webp',alt:'Egg hopper with lunu miris and a glass of tea'},
};
const defaultCopy = {description:'Show customers what you make, where to find you and how to get in touch. Start with your business name, town and phone number.',name:'Business name',town:'Town',image:'/images/listings/bakery-3.webp',alt:'Pastries on a baking tray'};

const typeIcons:Record<BusinessType,typeof Store>={restaurant:Utensils,cafe:Coffee,bakery:CakeSlice,food_brand:Package,maker:CookingPot,grocery:ShoppingBasket,farm:Sprout,caterer:ChefHat,mobile_food:Truck,other:Store,gift_creator:Package,home_living:Armchair,fashion:Shirt,beauty_wellness:Flower2,lifestyle_brand:Package,gift_business:Gift,retailer:Store,experience:Palette};
const preferredTypes:BusinessType[]=['restaurant','cafe','bakery','food_brand','maker','grocery','farm','caterer','mobile_food'];
const orderedTypes:BusinessType[]=[...preferredTypes,...selectableBusinessTypes.filter(t=>!preferredTypes.includes(t)&&t!=='other'),'other'];

export function SupplierSignupForm({onboarding=false}:{onboarding?:boolean}) {
 const {user,loading,refreshAuth,logout}=useAuth();
 const router=useRouter(),params=useSearchParams();
 const requestedType=params.get('type');
 const [selectedType,setSelectedType]=useState<BusinessType|''>(()=>requestedType==='gift_creator'?'maker':selectableBusinessTypes.find(t=>t===requestedType)||'');
 const [specialties]=useState<BusinessSpecialty[]>(()=>businessSpecialties.filter(s=>params.getAll('specialty').includes(s)).slice(0,8));
 const [offeringModel,setOfferingModel]=useState<OfferingModel>('both');
 const [step,setStep]=useState<2|3>(2);
 const [offerings,setOfferings]=useState<Offering[]>(()=>offeringsFromSpecialties(specialties)),[custom,setCustom]=useState(''),[customCategory,setCustomCategory]=useState<BusinessSpecialty|''>('');
 const [draftLoaded,setDraftLoaded]=useState(false),[review,setReview]=useState(false),[submitted,setSubmitted]=useState(false);
 const [name,setName]=useState(''),[town,setTown]=useState(''),[phone,setPhone]=useState('');
 const [feedback,setFeedback]=useState('');
 const [reviewVersion,setReviewVersion]=useState<number|undefined>();
 const [draftStatus,setDraftStatus]=useState('');
 const queue=useRef<Promise<void>>(Promise.resolve());
 const [error,setError]=useState(''),[busy,setBusy]=useState(false);
 const query=new URLSearchParams();
 if(selectedType)query.set('type',selectedType);
 specialties.forEach(s=>query.append('specialty',s));
 if(params.get('complete')==='1')query.set('complete','1');
 const joinPath='/dashboard/business-onboarding'+(query.size?'?'+query.toString():'');
 const copy=selectedType?typeCopy[selectedType]:defaultCopy;
 const existing= user?.role==='supplier'&&params.get('complete')!=='1';
 const blocked=!!user&&!isBusinessApplicant(user.role,user.secondaryRoles);
 const userId=user?.userId;
 useEffect(()=>{if(!onboarding||!userId||blocked||existing)return;let active=true;authenticatedApiFetch('/api/suppliers/onboarding-draft').then(async res=>{if(!res.ok)throw Error('Unable to load your saved setup');const {draft,feedback}=await res.json();if(!active)return;setFeedback(feedback || '');if(draft){setName(draft.name||'');if(draft.type)setSelectedType(draft.type);if(draft.offeringModel)setOfferingModel(draft.offeringModel);if(draft.offerings)setOfferings(draft.offerings);setTown(draft.town||'');setPhone(draft.phone||'');if(draft.step===3&&draft.type)setStep(3);setReviewVersion(draft.reviewVersion);}if(!draft?.phone&&user?.phoneNumber)setPhone(user.phoneNumber);setDraftLoaded(true);}).catch(()=>{if(active){setError('Unable to load saved setup. Refresh to retry.');}});return()=>{active=false};},[onboarding,userId,blocked,existing,user?.phoneNumber]);
 function persist(next:2|3){
  const body=JSON.stringify({name:name.trim(),...(selectedType?{type:selectedType}:{}),offeringModel,offerings,town,phone,step:next,...(reviewVersion!==undefined?{reviewVersion}:{})});
  const work=queue.current.catch(()=>{}).then(async()=>{const res=await authenticatedApiFetch('/api/suppliers/onboarding-draft',{method:'PUT',body});if(!res.ok){const result=await res.json().catch(()=>null);throw Error(result?.error||'Unable to save your progress. Please retry.');}});
  queue.current=work;
  return work;
 }
 useEffect(()=>{if(!onboarding||!draftLoaded||blocked||existing||submitted||busy)return;const timer=setTimeout(()=>{setDraftStatus('Saving draft…');void persist(step).then(()=>setDraftStatus('Draft saved')).catch(()=>setDraftStatus('Draft not saved. Retry before leaving.'));},1200);return()=>clearTimeout(timer);},[onboarding,draftLoaded,blocked,existing,submitted,busy,name,town,phone,selectedType,offeringModel,offerings,step,reviewVersion]);
 async function saveDraft(next:2|3){setBusy(true);setError('');try{await persist(next);setStep(next);setDraftStatus('Draft saved');return true;}catch(e){setError(e instanceof Error?e.message:'Unable to save');return false;}finally{setBusy(false);}}
 function toggleOffering(o:Offering){setOfferings(v=>v.some(x=>x.label.toLowerCase()===o.label.toLowerCase())?v.filter(x=>x.label.toLowerCase()!==o.label.toLowerCase()):v.length<8?[...v,o]:v);}
 function addCustom(){const parsed=offeringSchema.safeParse({label:custom,category:customCategory||null});if(!parsed.success){setError('Enter a short product or service specialty (2–60 characters).');return;}if(offerings.length>=8){setError('Choose up to eight specialties.');return;}if(offerings.some(x=>x.label.toLowerCase()===parsed.data.label.toLowerCase()))return;setOfferings(v=>[...v,parsed.data]);setCustom('');setCustomCategory('');setError('');}
 const begun=useRef(false);
 useEffect(()=>{if(!onboarding||!draftLoaded||blocked||existing||reviewVersion!==undefined||begun.current)return;begun.current=true;trackEvent('begin_business_registration');},[onboarding,draftLoaded,blocked,existing,reviewVersion]);
 useEffect(()=>{if(onboarding&&!loading&&!user)router.replace('/auth/login?redirect='+encodeURIComponent(joinPath));},[onboarding,loading,user,router,joinPath]);
 async function submit(event:FormEvent<HTMLFormElement>){
  event.preventDefault();
  if(!onboarding||!user||busy||!selectedType||step!==3)return;
  const normalized=normalizeSriLankanPhone(phone);if(!normalized){setError('Enter a valid Sri Lankan phone number, e.g. 077 123 4567.');return;}
  if(!review){if(await saveDraft(3)){setReview(true);trackAcquisition('business_application_preview');}return;}
  setBusy(true);setError('');
  try{
   await persist(3);
   const res=await authenticatedApiFetch('/api/suppliers/register',{method:'POST',body:JSON.stringify({businessType:selectedType,offeringModel,businessSpecialties:canonicalSpecialties(offerings),offerings,companyName:name,town,country:'Sri Lanka',phone:normalized,...(reviewVersion!==undefined?{reviewVersion}:{})})});
   const result=await res.json();
   if(!res.ok)throw new Error(result.error||'Unable to submit your business page.');
   setSubmitted(true);if(res.status===201)trackEvent('complete_business_registration',{category:selectedType,offers:offeringModel});trackAcquisition('business_application_submitted');try{await refreshAuth();}catch{ /* Submission is already committed. */ }
  }catch(e){setError(e instanceof Error?e.message:'Please try again.');}finally{setBusy(false);}
 }
 if(blocked)return <section className="editorial-wrap py-12"><h1 className="maker-headline">Use a member account</h1><p className="my-4">You are signed in with a staff or administrator account. Switch accounts before registering a business.</p><button type="button" className="fp-onboard-primary" onClick={async()=>{await logout();router.push('/join')}}>Switch account</button><Link href="/dashboard" className="ml-4 underline">Back to dashboard</Link></section>;
 if(submitted)return <section className="editorial-wrap py-12"><CheckCircle size={36}/><h1 className="maker-headline">Application submitted!</h1><p className="my-4">Your business application is private while FreshPick reviews it. Track the status in your dashboard. After approval, open Business Studio, choose a page address and add a public contact. Your page stays private until you publish it.</p><Link href="/dashboard" className="fp-onboard-primary">View application status</Link></section>;
 if(!onboarding)return <div className="maker-hero fp-join fp-join-premium min-w-0"><div className="maker-hero-copy min-w-0">
 <p className="fp26-label">FreshPick for Business · Free registration</p><h1 className="maker-headline">Give your business a place of its own.</h1><p className="my-5 max-w-lg leading-7">{defaultCopy.description}</p>
 {selectedType&&<p className="fp-join-type"><span>Applying as</span> <strong>{businessTypeLabels[selectedType]}</strong> <Link href="/for-businesses#business-explorer-title">Change</Link></p>}
 {feedback && <aside className="my-4 rounded-xl bg-secondary p-4"><strong>Review feedback</strong>
   <p className="whitespace-pre-wrap break-words">{feedback}</p>
 </aside>}
 <div className="fp-onboard-step"><strong>Free to get started.</strong><span className="block mt-1 text-sm">No credit card required. We review your application before you publish.</span></div>
 <ol className="fp-join-steps my-5 grid gap-2 text-sm leading-6"><li><strong>01.</strong> Create your free account.</li><li><strong>02.</strong> Complete your business details.</li><li><strong>03.</strong> Submit your application for review.</li></ol>
 {loading?<p role="status">Loading account…</p>:existing?<Link href="/dashboard" className="fp-onboard-primary">View application or business studio</Link>:<div className="grid gap-4"><div className="flex flex-col items-start gap-3 sm:flex-row sm:flex-wrap sm:items-center"><Link className="fp-onboard-primary" href={user?joinPath:'/auth/signup/customer?redirect='+encodeURIComponent(joinPath)}>{user?'Continue to business setup':'Create a free business account'}<ArrowRight size={18}/></Link>{!user&&<Link className="inline-flex min-h-11 items-center underline" href={'/auth/login?redirect='+encodeURIComponent(joinPath)}>Already registered? Sign in</Link>}</div></div>}
 </div><div className="maker-hero-photo fp-join-visual"><Image fill priority sizes="(max-width:767px) 100vw, 53vw" className="object-cover" src={copy.image||defaultCopy.image} alt={copy.image?copy.alt:defaultCopy.alt}/><div className="fp-join-photo-caption"><p>Your FreshPick page</p><strong>Your products, prices and contact details in one place.</strong><span>Illustrative food image</span></div></div></div>;
 if(loading||!user)return <section className="editorial-wrap py-12"><h1 className="font-serif text-3xl">Business setup</h1><p role="status">Opening your account…</p></section>;
 if(existing)return <div className="editorial-wrap grid justify-items-start gap-4 py-10"><h1 className="font-serif text-3xl">Your business is already registered.</h1><Link href="/dashboard" className="fp-onboard-primary">View application or business studio</Link></div>;
 if(!draftLoaded)return <section className="editorial-wrap py-12"><h1 className="font-serif text-3xl">Business setup</h1><p role="status">{error||'Loading your saved setup…'}</p>{error&&<button type="button" onClick={()=>window.location.reload()}>Retry</button>}</section>;
 return <div className="editorial-wrap py-6 md:py-10"><section className="mx-auto max-w-3xl fp-onboard-card">
 <p className="fp26-label">FreshPick for Business · Guided setup</p><h1 className="mt-3 font-serif text-3xl leading-tight md:text-4xl">{step===2?'Choose your business type.':'Introduce your business.'}</h1>
 <div className="fp-onboard-step my-5" aria-live="polite"><p className="text-xs font-semibold">Step {step} of 3</p><progress className="mt-2 h-2 w-full accent-fp-green" value={step} max={3} aria-label="Business setup progress"/><p className="mt-1 text-sm">Account created · {step===2?'Choose your business type':'Add business details'}</p></div>
 {!name&&!town&&reviewVersion===undefined&&<ResumePreview apply={(n,t)=>{setName(n);setTown(t);setReview(false)}}/>}
 {step===2?<div className="grid gap-4"><fieldset className="grid min-w-0 gap-3"><legend className="font-semibold text-lg">What does your business do?</legend><p className="text-sm leading-6 text-muted-foreground">Choose your main activity. You can change this later.</p><div className="grid grid-cols-1 gap-2 sm:grid-cols-2">{orderedTypes.map(t=>{const Icon=typeIcons[t];return <button key={t} type="button" aria-pressed={selectedType===t} className="fp-onboard-option" onClick={()=>{if(selectedType!==t){setSelectedType(t);setOfferings([]);setCustom('');setCustomCategory('');}}}><span className="flex w-full items-center justify-between gap-2"><Icon size={22} aria-hidden="true"/>{selectedType===t&&<CheckCircle size={18} aria-hidden="true"/>}</span><strong className="text-sm">{businessTypeLabels[t]}</strong><span className="text-xs leading-5">{businessTypeDetails[t].description}</span><span className="text-xs leading-5 opacity-80">Examples: {businessTypeDetails[t].examples}</span></button>})}</div></fieldset>{selectedType&&<fieldset className="grid gap-2"><legend className="mb-2 text-lg font-semibold">What can customers get from you?</legend>{offeringModels.map(model=><label key={model} className="fp-onboard-radio"><input type="radio" name="offeringModel" value={model} checked={offeringModel===model} onChange={()=>setOfferingModel(model)}/><span><strong className="block text-sm">{offeringModelLabels[model]}</strong><span className="text-xs leading-5">{offeringModelHints[model]}</span></span></label>)}</fieldset>}{selectedType&&<fieldset className="grid gap-3 rounded-lg border p-4"><legend className="font-semibold">{selectedType==='food_brand'?'What products do you sell?':'What do you offer?'}</legend><p className="text-sm">Optional: choose up to eight specialties now, or continue and add individual products later.</p><div className="flex flex-wrap gap-2">{suggestionsFor(selectedType).map(o=><button type="button" key={o.label} aria-pressed={offerings.some(x=>x.label===o.label)} className="rounded-full border px-3 py-2 aria-pressed:bg-green-100 aria-pressed:text-green-950" onClick={()=>toggleOffering(o)}>{o.label}</button>)}</div><label className="grid gap-1">Add your own specialty<input maxLength={60} className="rounded-lg border p-2" value={custom} onChange={e=>setCustom(e.target.value)} placeholder="e.g. Vegan brownies"/></label><label className="grid gap-1">Closest discovery category (optional)<select className="rounded-lg border p-2" value={customCategory} onChange={e=>setCustomCategory(e.target.value as BusinessSpecialty|'')}><option value="">Not sure — no category mapping yet</option>{businessSpecialties.map(s=><option key={s} value={s}>{specialtyLabels[s]}</option>)}</select></label><button type="button" className="underline text-left" onClick={addCustom}>+ Add specialty</button><div className="flex flex-wrap gap-2" aria-label="Selected specialties">{offerings.map(o=><button key={o.label} type="button" className="rounded-full border px-3 py-2" onClick={()=>toggleOffering(o)}>{o.label} ×</button>)}</div><p role="status" className="text-xs">{draftStatus}</p><p className="text-xs">{offerings.length} of 8 selected · preview: {name} · {businessTypeLabels[selectedType]}</p></fieldset>}{error&&<p role="alert">{error}</p>}<button type="button" className="fp-onboard-primary" disabled={!selectedType||busy} onClick={()=>{trackAcquisition('business_setup_continue');void saveDraft(3)}}>Continue <ArrowRight size={18}/></button></div>:
 <form onSubmit={submit} className="grid gap-4"><button type="button" className="flex items-center gap-2 text-sm underline" onClick={()=>{setReview(false);void saveDraft(2)}} disabled={busy}><ArrowLeft size={16}/> Change business type</button><p className="text-sm font-semibold">{selectedType?businessTypeLabels[selectedType]:''}</p><p className="text-sm leading-6">{copy.description}</p>
 <label className="grid gap-2 text-sm font-semibold">{copy.name}<input required maxLength={150} name="name" value={name} onChange={e=>{setName(e.target.value);setReview(false)}} autoComplete="organization" className="block min-h-12 min-w-0 w-full rounded-xl border p-3 text-base font-normal"/></label>
 <label className="grid gap-2 text-sm font-semibold">Country<select name="country" defaultValue="Sri Lanka" required className="block min-h-12 w-full rounded-xl border bg-white p-3"><option>Sri Lanka</option></select></label><p className="text-xs text-muted-foreground">Currently accepting Sri Lankan business applications. <Link href="/countries" className="underline">Suggest another country</Link>.</p>
 <label className="grid gap-2 text-sm font-semibold">{copy.town}<input required minLength={2} maxLength={100} name="town" value={town} onChange={e=>{setTown(e.target.value);setReview(false)}} autoComplete="address-level2" className="block min-h-12 min-w-0 w-full rounded-xl border p-3 text-base font-normal"/></label>
 {<label className="grid gap-2 text-sm font-semibold">Contact phone<input type="tel" name="phone" value={phone} onChange={e=>{setPhone(e.target.value);setReview(false)}} required maxLength={32} autoComplete="tel" className="block min-h-12 w-full rounded-xl border p-3 text-base font-normal"/></label>}
 {review&&<section className="grid gap-3 rounded-2xl border border-border p-4" aria-labelledby="business-preview-title"><p className="fp26-label">Private application preview</p><h2 id="business-preview-title" className="font-serif text-2xl">{name}</h2><p className="text-sm">{selectedType&&businessTypeLabels[selectedType]} · {offeringModelLabels[offeringModel]} · {town}, Sri Lanka</p>{offerings.length>0&&<ul className="flex flex-wrap gap-2" aria-label="Business offerings">{offerings.map(o=><li key={o.label} className="rounded-full border px-3 py-1 text-xs">{o.label}</li>)}</ul>}<p className="text-sm">Contact phone for review: {normalizeSriLankanPhone(phone)||phone}</p><p className="text-sm text-muted-foreground">This is a private preview, not a published listing. After approval you can add your images, public contact links, menu and products in Business Studio.</p><button type="button" className="min-h-11 justify-self-start underline" onClick={()=>setReview(false)}>Edit details</button></section>}
 {error&&<p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-800">{error}</p>}<button className="fp-onboard-primary" disabled={busy||!selectedType}>{busy?'Saving…':review?'Submit business for review':'Review application'}<ArrowRight size={18}/></button><p role="status" className="text-xs text-muted-foreground">{draftStatus}</p><p className="text-xs text-muted-foreground">We review business applications before publishing. Track your status in your dashboard.</p></form>}
 </section></div>;
}
