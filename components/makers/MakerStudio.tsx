'use client';

import { availabilityLabel } from '@/lib/listingAvailability';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { ArrowUpRight, BookOpen, Box, CheckCircle2, Circle, ClipboardList, Globe2, LayoutGrid, Plus, Radio, Store, BarChart3, CalendarDays, Share2 } from 'lucide-react';
import { WorkspaceHero, WorkspaceMetric } from '@/components/workspace/WorkspaceContent';
import LiveStudio from './LiveStudio';
import {BusinessEngagementSummary} from '@/components/discovery/BusinessEngagementSummary';
import SpecialtyPicker from './SpecialtyPicker';
import ArticleEditor from './ArticleEditor';
import MediaField from './MediaField';
import ProductCSV from './ProductCSV';
import MenuTextImport from './MenuTextImport';
import PublishReview from './PublishReview';
import LiveChecklist from '@/components/requests/LiveChecklist';
import ProfileAssistant from './ProfileAssistant';
import {suggestHandle} from '@/lib/businessPreview';
import BusinessMarketingKit from './BusinessMarketingKit';
import {dietaryTags,dietaryLabels} from '@/lib/productIntake';
import {businessMediaSource,readArticleCover} from '@/lib/businessMedia';
import {resolveMakerContacts} from '@/lib/makerContacts';
import {offeringModels,offeringModelLabels,sellsProducts,type OfferingModel} from '@/lib/offeringModel';
import {businessSetup} from '@/lib/businessPresentation';
import {businessArticleTopics} from '@/lib/businessSpecialties';
import { authenticatedApiFetch } from '@/lib/api/authenticated-fetch';
import {readWorkspace} from '@/lib/api/workspace-read';
import { foodKinds, fulfilmentOptions, makerImageSrc, makerItemPath, formatMakerDate } from '@/lib/makers';

import {selectableBusinessTypes,businessTypeLabels,businessTypeDetails,isVenueOnly,type BusinessType} from '@/lib/businessTypes';

type Profile = {
  publicMapLatitude?:number|null;publicMapLongitude?:number|null;
  businessLogo?:string|null;businessCover?:string|null;
  offeringModel?:OfferingModel;businessOfferingLabels?:string[];
  businessType?:BusinessType;businessSpecialties?:string[];businessWebsite?:string|null;businessInstagram?:string|null;
  businessPublicEmail?:string|null;businessPublicPhone?:string|null;businessFacebook?:string|null;businessTikTok?:string|null;
  makerHandle: string | null; makerBio: string | null; makerTown: string | null;
  makerWhatsApp: string | null; makerFulfilment: string | null; makerPublished: boolean;
};
type OfferingFields = { id: string; name: string; description: string | null; price: string | null; image: string | null };
type Item = OfferingFields & {
  netGrams?: number | null; availabilityConfirmedAt?: string | null; slug: string; kind: string; madeToOrder: boolean; published: boolean; updatedAt: string; moderationBlocked?:boolean;dietaryTags?:string[];
  contactWhatsApp?:string|null;contactEmail?:string|null;contactPhone?:string|null;contactWebsite?:string|null;purchaseUrl?:string|null;
  batches: { id: string; readyAt: string; cutoff: string; soldOut: boolean }[];
};
type Story = {
  id: string; slug: string; title: string; excerpt: string; content: string; category?:string|null; featuredImage?:unknown;
  published: boolean; updatedAt:string; makerItems: { itemId: string }[];
};
type Studio = { profileAiEnabled?:boolean; supplier: Profile; items: Item[]; stories: Story[] };
const fields = 'block min-h-11 w-full rounded-md border border-border bg-background px-3 py-2 text-sm font-normal';
const label = 'grid gap-1.5 text-sm font-semibold';
const primary = 'inline-flex min-h-11 items-center rounded-lg bg-brand-action px-4 text-sm font-semibold text-brand-action-ink hover:bg-brand-action-hover disabled:opacity-50';
const plain = 'text-sm font-semibold text-brand-green underline disabled:opacity-50';
const panel = 'ws-panel ws-studio-form space-y-4';
const heading = 'ws-panel-title';

async function uploadedMedia(form:FormData,name:string,previous?:string|null){
 const file=form.get(name);
 if(file instanceof File&&file.size){const upload=new FormData();upload.set('image',file);const response=await authenticatedApiFetch('/api/upload/images/products',{method:'POST',body:upload});const result=await response.json();if(!response.ok)throw new Error(result.error||'Unable to upload image.');const src=businessMediaSource(result.data?.url);if(!src)throw new Error('Image upload did not return a valid image.');return src;}
 return form.has(name+'Remove')?null:businessMediaSource(previous)||null;
}

async function readStudio(signal?: AbortSignal): Promise<Studio> {
  return readWorkspace<Studio>('/api/suppliers/maker',signal);
}

export default function MakerStudio({ businessName }: { businessName: string | null }) {
  const [studio, setStudio] = useState<Studio>();
  const [notice, setNotice] = useState<{ text: string; error?: boolean }>();
  const [busy, setBusy] = useState(false);
  const [loadVersion,setLoadVersion]=useState(0);
  const [needsReload, setNeedsReload] = useState(false);
  const [itemEdit, setItemEdit] = useState<string | null>(null);
  const profileForm = useRef<HTMLFormElement>(null);
  const itemEditorHeading = useRef<HTMLHeadingElement>(null);
  const [itemPage,setItemPage]=useState(1),[storyPage,setStoryPage]=useState(1);
  const [tab, setTab] = useState('Overview');
  const [storyEdit, setStoryEdit] = useState('');
  const [editorVersion,setEditorVersion]=useState(0);
  const itemRequest=useRef<string|null>(null),storyRequest=useRef<string|null>(null);
  const saving=useRef(false);

  useEffect(() => {
    const controller = new AbortController();
    readStudio(controller.signal).then(value => {
      if (controller.signal.aborted) return;
      setStudio(value);
      setNeedsReload(false);
      setNotice(undefined);
    }).catch(error => {
      if (!controller.signal.aborted) setNotice({ text: error.message, error: true });
    });
    return () => controller.abort();
  }, [loadVersion]);

  useEffect(() => {
    if (tab === 'Items' && itemEdit !== null) itemEditorHeading.current?.focus();
  }, [itemEdit, tab]);

  async function save(build: () => object | Promise<object>, message: string, onSaved?: () => void) {
    if(saving.current)return;saving.current=true;
    setBusy(true);
    setNotice(undefined);
    try {
      const body = await build();
      const response = await authenticatedApiFetch('/api/suppliers/maker', {
        method: 'POST', body: JSON.stringify(body),
      });
      const result = await response.json();
      if (!response.ok) {
        if (response.status === 409 && 'action' in body && (body.action === 'item'||body.action==='story')) setNeedsReload(true);
        throw new Error(result.error || 'Unable to save your changes.');
      }
      onSaved?.();
      try {
        setStudio(await readStudio());
        setNotice({ text: message });
      } catch {
        setNeedsReload(true);
        setNotice({ text: 'Saved. Reload your listings to see the changes.' });
      }
    } catch (error) {
      setNotice({ text: error instanceof Error ? error.message : 'Unable to save your changes.', error: true });
    } finally {
      saving.current=false;setBusy(false);
    }
  }

  if (!studio) return <div className="ws-stack">
    <WorkspaceHero title="Business studio" description={businessName ?? undefined} />
    <section className="ws-panel">
      <p role={notice?.error ? 'alert' : 'status'} className="ws-note">{notice?.text || 'Loading business studio…'}</p>
      {notice?.error && <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" className="ws-button ws-button-dark" onClick={() => { setNotice(undefined); setLoadVersion(v => v + 1); }}>Try again</button>
        <Link href="/contact" className="ws-button ws-button-outline">Contact FreshPick</Link>
      </div>}
    </section>
  </div>;

  const { supplier, items, stories } = studio;
  const venue = isVenueOnly(supplier.businessType);
  const products = sellsProducts(supplier);
  const publicPage = supplier.makerPublished && !!supplier.makerHandle && Object.values(resolveMakerContacts(supplier)).some(Boolean);
  const item = items.find(entry => entry.id === itemEdit);
  const story = stories.find(entry => entry.id === storyEdit);
  const source = item;
  const sourceImage = makerImageSrc(source?.image ?? null);
  const openItems = items.filter(entry => entry.published&&!entry.moderationBlocked);
  const profilePath = `/makers/${supplier.makerHandle}`;
  const visibleItems=items.slice((Math.min(itemPage,Math.max(1,Math.ceil(items.length/20)))-1)*20,Math.min(itemPage,Math.max(1,Math.ceil(items.length/20)))*20);
  const visibleStories=stories.slice((Math.min(storyPage,Math.max(1,Math.ceil(stories.length/20)))-1)*20,Math.min(storyPage,Math.max(1,Math.ceil(stories.length/20)))*20);
  const publicStories=stories.filter(entry=>entry.published).length;
  const setup=businessSetup(supplier,openItems.length);
  const completed=setup.filter(step=>step.complete).length;

  function openStep(key: typeof setup[number]['key']) {
    if (key === 'offerings' && supplier.makerHandle) {
      setTab('Items');
      if (!items.length) setItemEdit('new');
      return;
    }
    setTab('Profile');
    const field = {
      identity: 'handle', description: 'bio', contact: supplier.makerTown?.trim() ? 'phone' : 'town',
      photo: 'cover', visibility: 'published', offerings: 'handle', services: 'services',
    }[key];
    requestAnimationFrame(() => {
      const input = profileForm.current?.elements.namedItem(field);
      if (input instanceof HTMLElement) input.focus();
    });
  }

  function submitProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const element=event.currentTarget;
    const form = new FormData(element);
    if (products && form.get('offeringModel') === 'services' && openItems.length && !window.confirm(`Switch to services only? ${openItems.length === 1 ? 'Your published listing' : `Your ${openItems.length} published listings`} will be hidden from customers and kept as drafts.`)) return;
    void save(async () => ({
      logo:await uploadedMedia(form,'logo',supplier.businessLogo),cover:await uploadedMedia(form,'cover',supplier.businessCover),
      action: 'profile', offeringModel:form.get('offeringModel'), services:String(form.get('services')||'').split('\n').map(line=>line.trim()).filter(Boolean), businessType:form.get('businessType'),businessSpecialties:form.getAll('businessSpecialties'),website:form.get('website'),instagram:form.get('instagram'), handle: form.get('handle'), bio: form.get('bio'), town: form.get('town'),
      publicMapLocation:form.has('publishMapPin')?{latitude:String(form.get('mapLat')||'').trim()?Number(form.get('mapLat')):null,longitude:String(form.get('mapLon')||'').trim()?Number(form.get('mapLon')):null,consent:true}:null,
      publicEmail:form.get('publicEmail'),publicPhone:form.get('publicPhone'),facebook:form.get('facebook'),tiktok:form.get('tiktok'),
      phone: form.get('phone'), fulfilment: form.get('fulfilment'), published: form.has('published'),
    }), form.has('published')?'Your business page is public. Share it from Overview.':'Private profile saved. Publish when you are ready.',()=>{element.querySelectorAll<HTMLInputElement>('input[type=file]').forEach(input=>input.value='');element.querySelectorAll<HTMLInputElement>('input[name=logoRemove],input[name=coverRemove]').forEach(input=>input.checked=false);});
  }

  function submitItem(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const element = event.currentTarget;
    const form = new FormData(element);
    void save(async () => {
      let image = form.has('removeImage') ? null : sourceImage || null;
      const file = form.get('photo');
      if (file instanceof File && file.size) {
        const upload = new FormData();
        upload.set('image', file);
        const response = await authenticatedApiFetch('/api/upload/images/products', { method: 'POST', body: upload });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || 'Unable to upload your photo.');
        image = result.data.url;
      }
      return {
        action: 'item', requestId:item?undefined:(itemRequest.current??=crypto.randomUUID()), id: item?.id, updatedAt: item?.updatedAt, name: form.get('name'), description: form.get('description'),
        kind: form.get('kind'), price: form.get('price') ? Number(form.get('price')) : null, image,
        contactWhatsApp:form.get('contactWhatsApp'),contactEmail:form.get('contactEmail'),contactPhone:form.get('contactPhone'),contactWebsite:form.get('contactWebsite'),purchaseUrl:form.get('purchaseUrl'),
        netGrams: form.get('netGrams') ? Number(form.get('netGrams')) : null,
        availability: form.get('availability') || undefined,
        dietaryTags:form.getAll('dietaryTags'),madeToOrder: form.has('madeToOrder'), published: form.has('published'),
      };
    }, 'Item saved.', () => { itemRequest.current=null;element.reset(); setItemEdit(null); });
  }

  function submitBatch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const element = event.currentTarget;
    const form = new FormData(element);
    void save(() => ({
      action: 'batch', itemId: form.get('itemId'), note: form.get('note'), price: Number(form.get('price')),
      cutoff: form.get('cutoff'), readyAt: form.get('readyAt'),
    }), 'Batch saved.', () => element.reset());
  }

  function submitStory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const element = event.currentTarget;
    const form = new FormData(element);
    void save(async () => {
      const previous=readArticleCover(story?.featuredImage);
      const alt=String(form.get('articleCoverAlt')||'').trim();
      const file=form.get('articleCover');
      if((file instanceof File&&file.size||previous&&!form.has('articleCoverRemove'))&&!alt)throw new Error('Describe the article cover image before saving.');
      const cover=await uploadedMedia(form,'articleCover',previous?.url);
      return {
      featuredImage:cover?{url:cover,alt}:null,
      action: 'story', requestId:story?undefined:(storyRequest.current??=crypto.randomUUID()),updatedAt:story?.updatedAt,id: story?.id, category:form.get('category')||null, title: form.get('title'), excerpt: form.get('excerpt'),
      content: form.get('content'), itemIds: form.getAll('itemIds'), published: form.has('published'),
    }; }, 'Story saved.', () => { storyRequest.current=null;element.reset(); setStoryEdit(''); setEditorVersion(v=>v+1); });
  }

  const tabs = [
    { id: 'Overview', title: 'Overview', icon: LayoutGrid },
    { id: 'Profile', title: 'Profile', icon: Store },
    ...(supplier.makerHandle ? [
      ...(products ? [{ id: 'Items', title: venue ? 'Menu items' : 'Products', icon: Box }] : []),
      ...(products && !venue ? [{ id: 'Batches', title: 'Batches', icon: ClipboardList }] : []),
      { id: 'Stories', title: 'Articles', icon: BookOpen },
      { id: 'Live', title: 'Live', icon: Radio },
    ] : []),
  ];

  return <div className="ws-stack" aria-busy={busy}>
    <WorkspaceHero title="Business studio" description={(businessName ? businessName+' · ' : '') + (publicPage ? `Your page is live. Keep ${products ? 'prices' : 'services'} and contact details current.` : 'Your page is private. Add your details and choose when to publish.')} action={
      <>
         {publicPage ? <Link href={profilePath} className="ws-button ws-button-primary">View business portfolio <ArrowUpRight size={16} aria-hidden="true" /></Link> :
          tab !== 'Profile' && <button type="button" className="ws-button ws-button-primary" onClick={() => setTab('Profile')}>Set up your page</button>}
        {tab === 'Overview' && products && supplier.makerHandle && <button type="button" disabled={busy} className="ws-button ws-button-outline" onClick={() => {
          setTab('Items');
          setItemEdit('new');
        }}><Plus size={16} aria-hidden="true" /> {venue ? 'Add menu item' : 'Add product'}</button>}
      </>
    } />
    {notice && <div className={`ws-studio-notice rounded-lg border bg-background p-3 text-sm ${notice.error ? 'border-red-300 text-red-700' : 'border-border text-brand-green'}`}>
      <p role={notice.error ? 'alert' : 'status'}>{notice.text}</p>
      {needsReload && <button
        type="button"
        className={`min-h-11 ${plain}`}
        onClick={() => {
          setItemEdit(null);
          setLoadVersion(value => value + 1);
        }}
      >Reload listings</button>}
    </div>}
    <nav aria-label="Publishing tools" className="ws-studio-tabbar">
      {tabs.map(({ id, title, icon: Icon }) => (
        <button type="button" key={id} onClick={() => setTab(id)} aria-pressed={tab === id} className="ws-button">
          <Icon size={16} aria-hidden="true" /> {title}
        </button>
      ))}
    </nav>

    {tab === 'Overview' && <>
      <LiveChecklist onStep={openStep}/>
      {publicPage && <BusinessEngagementSummary products={products}/>}
      <div className="ws-columns">
        <section className="ws-panel ws-panel-tint" aria-labelledby="public-page-status">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <h2 id="public-page-status" className="ws-panel-title !mb-0">Business page</h2>
            <span className={`ws-pill ${publicPage ? '' : 'ws-pill-quiet'}`}>{publicPage ? 'Public' : 'Private'}</span>
          </div>
          <p className="ws-note">{publicPage ? 'Customers can find your published listings and send requests. Check Requests to reply.' : 'Your business cannot receive guest requests while private. Choose an address, add a public contact and publish when ready.'}</p>
          <button type="button" onClick={() => setTab('Profile')} className="ws-button ws-button-dark mt-4">Edit public profile</button>
          {publicPage && <Link className="ws-button ws-button-outline mt-4 ml-2" href="/dashboard/requests">Requests</Link>}
          {!supplier.businessCover && <p className="ws-note mt-4">Choose a photo of your business or products so customers can see what you offer.</p>}
        </section>
        <section className="ws-panel" aria-labelledby="setup-title">
          <h2 id="setup-title" className="ws-panel-title">Page setup</h2>
          <p className="ws-note">{completed} of {setup.length} suggestions complete</p>
          <progress aria-label="Business page setup progress" className="ws-studio-progress my-3" value={completed} max={setup.length} />
          <ul className="grid gap-2 text-sm">
            {setup.map(step => {
              const Icon = step.complete ? CheckCircle2 : Circle;
              return <li key={step.key} className="flex items-center gap-2">
                <Icon size={16} className="shrink-0 text-brand-green" aria-hidden="true" />
                {step.complete ? <span>{step.label}<span className="sr-only"> complete</span></span> :
                  step.key === 'offerings' && !supplier.makerHandle ? <span>{step.label} after saving your page address</span> :
                  <button className="min-h-11 text-left font-semibold underline underline-offset-4" type="button" onClick={()=>openStep(step.key)}>
                    {step.label}
                  </button>}
              </li>;
            })}
          </ul>
        </section>
      </div>
      {publicPage && <section aria-label="Studio totals" className={`ws-metrics ${venue ? 'ws-metrics-three' : ''}`}>
        {products && <><WorkspaceMetric label={venue ? 'Public menu items' : 'Public products'} value={openItems.length} icon={Globe2} />
        <WorkspaceMetric label="Total listings" value={items.length} icon={Box} />
        </>}
        {products && !venue && <WorkspaceMetric label="Open batches" value={openItems.reduce((sum, entry) => sum + entry.batches.filter(batch => !batch.soldOut&&new Date(batch.cutoff).getTime()>Date.now()).length, 0)} icon={ClipboardList} />}
        <WorkspaceMetric label="Public articles" value={publicStories} icon={BookOpen} />
      </section>}

      {publicPage&&<BusinessMarketingKit hasMenu={openItems.length>0} name={businessName||'Our business'} profilePath={profilePath}/>}
      <section aria-labelledby="business-growth-tools"><div className="ws-dashboard-heading"><div><h2 id="business-growth-tools">Grow your business</h2><p>Manage your presence, enquiries and discovery opportunities.</p></div></div><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{[{href:'/profile/growth',title:'Views and clicks',description:'View engagement, popular offerings and your wholesale listings',icon:BarChart3},{href:'/dashboard/requests',title:'Requests',description:'Orders, bookings, questions and quote requests',icon:ClipboardList},{href:'/contact?type=suggest&topic=food-event',title:'Submit an event',description:'Suggest an event for editorial review',icon:CalendarDays},...(publicPage?[{href:profilePath+'/menu',title:'Digital menu',description:'Share and print your public offerings',icon:Share2}]:[])].map(({href,title,description,icon:Icon})=><Link key={href} href={href} className="rounded-2xl border border-white/10 bg-fp-charcoal p-5 text-white hover:border-fp-leaf focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"><Icon size={23} className="text-fp-leaf" aria-hidden="true"/><h3 className="mt-3 font-semibold">{title}</h3><p className="mt-1 text-sm text-fp-on-dark-muted">{description}</p><span className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-fp-leaf">Open <ArrowUpRight size={15} aria-hidden="true"/></span></Link>)}</div></section>
    </>}
    {tab === 'Live' && <LiveStudio />}
    <section hidden={tab !== 'Profile'} className={panel}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className={heading}>Public profile</h2>
      </div>
      <form ref={profileForm} key={JSON.stringify([supplier.makerHandle,supplier.businessLogo,supplier.businessCover])} onSubmit={submitProfile} className="grid gap-4 md:grid-cols-2">
        <label className={label}>Business type<select name="businessType" className={fields} defaultValue={supplier.businessType||"maker"}>{(supplier.businessType&&!selectableBusinessTypes.includes(supplier.businessType)?[...selectableBusinessTypes,supplier.businessType]:selectableBusinessTypes).map(t=><option value={t} key={t}>{businessTypeLabels[t]}</option>)}</select><span className="text-xs font-normal text-muted-foreground">Choose your main activity. List food products and menu items on your profile.</span><details className="text-xs font-normal"><summary className="cursor-pointer">See category definitions</summary>{selectableBusinessTypes.map(t=><p key={t} className="mt-2"><strong>{businessTypeLabels[t]}:</strong> {businessTypeDetails[t].description}</p>)}</details></label>
        <label className={label}>What you offer
          <select name="offeringModel" className={fields} defaultValue={supplier.offeringModel || 'both'} aria-describedby="offering-model-hint">
            {offeringModels.map(model => <option key={model} value={model}>{offeringModelLabels[model]}</option>)}
          </select>
          <span id="offering-model-hint" className="text-xs font-normal text-muted-foreground">Choose “Services only” if customers contact you for work, such as event catering. Your page then shows services and no product list.</span>
        </label>
        <label className={`${label} md:col-span-2`}>Services or specialities, one per line (optional)
          <textarea name="services" className={fields} rows={3} defaultValue={supplier.businessOfferingLabels?.join('\n') || ''} placeholder={'Wedding catering\nCorporate lunches'} />
          <span className="text-xs font-normal text-muted-foreground">Up to eight short names. Shown on your public page.</span>
        </label>
        <div className="md:col-span-2"><SpecialtyPicker initial={supplier.businessSpecialties}/></div>
        <div className="md:col-span-2 grid gap-4 sm:grid-cols-2"><MediaField name="logo" title="Business logo" current={supplier.businessLogo} hint="Square image recommended."/><MediaField name="cover" title="Business cover photo" current={supplier.businessCover} hint="Wide landscape photograph recommended."/></div>
        <label className={label}>Public handle
          <input name="handle" className={fields} defaultValue={supplier.makerHandle || suggestHandle(businessName||'')} readOnly={!!supplier.makerHandle}
            required pattern="[a-z0-9]+(?:-[a-z0-9]+)*" minLength={3} maxLength={50} placeholder="your-business-name" />
          <span className="text-xs font-normal text-muted-foreground">Lowercase letters, numbers and hyphens. Check your address carefully. Your first save makes this handle permanent.</span>
        </label>
        <label className={label}>Town
          <input name="town" className={fields} defaultValue={supplier.makerTown || ''} required minLength={2} maxLength={100} />
        </label>
        <fieldset className="md:col-span-2 rounded-lg border p-4 space-y-3"><legend className="font-semibold">Public food map location (optional)</legend><p className="text-sm text-muted-foreground">Only enter a public storefront or agreed customer pickup point. Do not publish a private home address. Leaving consent unchecked removes the pin.</p><label className="flex gap-2 items-center"><input type="checkbox" name="publishMapPin" defaultChecked={supplier.publicMapLatitude!=null&&supplier.publicMapLongitude!=null}/> Publish these coordinates on FreshPick when my profile is public</label><div className="grid gap-3 sm:grid-cols-2"><label className={label}>Latitude<input name="mapLat" type="number" step="any" min="5.8" max="10" defaultValue={supplier.publicMapLatitude??''} className={fields}/></label><label className={label}>Longitude<input name="mapLon" type="number" step="any" min="79.4" max="82.1" defaultValue={supplier.publicMapLongitude??''} className={fields}/></label></div></fieldset>
        <label className={label}>Public WhatsApp number (optional)
          <input type="tel" name="phone" className={fields} defaultValue={supplier.makerWhatsApp || ''} maxLength={32} />
          <span className="text-xs font-normal text-muted-foreground">Add at least one public contact method before publishing. WhatsApp is optional.</span>
        </label>
        <label className={label}>How customers visit or enquire
          <select name="fulfilment" className={fields} defaultValue={supplier.makerFulfilment || 'Pickup'}>
            {fulfilmentOptions.map(option => <option key={option}>{option}</option>)}
          </select>
        </label>
        <label className={label}>Official website (optional)<input type="url" name="website" className={fields} defaultValue={supplier.businessWebsite||""} placeholder="https://"/></label>
        <label className={label}>Instagram profile (optional)<input type="url" name="instagram" className={fields} defaultValue={supplier.businessInstagram||""} placeholder="https://www.instagram.com/…"/></label>
        <fieldset className="md:col-span-2 grid gap-4 md:grid-cols-2 rounded-xl border border-border p-4">
          <legend className="px-2 font-semibold">Additional public contact channels</legend>
          <p className="md:col-span-2 text-xs text-muted-foreground">Optional. Only enter details you want customers to see. Your private account email is never used automatically.</p>
          <label className={label}>Public business email<input type="email" name="publicEmail" className={fields} maxLength={254} defaultValue={supplier.businessPublicEmail||''} placeholder="hello@example.com"/></label>
          <label className={label}>Public telephone<input type="tel" name="publicPhone" className={fields} maxLength={32} defaultValue={supplier.businessPublicPhone||''} placeholder="+94"/></label>
          <label className={label}>Facebook page<input type="url" name="facebook" className={fields} maxLength={2048} defaultValue={supplier.businessFacebook||''} placeholder="https://www.facebook.com/…"/></label>
          <label className={label}>TikTok profile<input type="url" name="tiktok" className={fields} maxLength={2048} defaultValue={supplier.businessTikTok||''} placeholder="https://www.tiktok.com/@…"/></label>
        </fieldset>
        <ProfileAssistant form={profileForm} aiEnabled={!!studio.profileAiEnabled}/>
        <label className={`${label} md:col-span-2`}>About your business
          <textarea name="bio" className={fields} rows={3} defaultValue={supplier.makerBio || ''} maxLength={1200} />
        </label>
        <label className="flex items-center gap-2 text-sm md:col-span-2">
          <input name="published" type="checkbox" defaultChecked={supplier.makerPublished} /> Make my profile, published offerings and articles public
        </label>
        <PublishReview form={profileForm} name={businessName||'Your business'} live={publicPage} busy={busy}/>
      </form>
    </section>

    {supplier.makerHandle && <>
      {products && <><section hidden={tab !== 'Items'} className={panel}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className={heading}>{venue ? 'Menu items' : 'Products'}</h2>
          <button type="button" disabled={busy || itemEdit === 'new'} className={primary} onClick={() => setItemEdit('new')}>
            {venue ? 'Add menu item' : 'Add product'}
          </button>
        </div>
        <MenuTextImport disabled={busy} reload={()=>setLoadVersion(v=>v+1)}/>
        <ProductCSV disabled={busy} reload={()=>setLoadVersion(v=>v+1)}/>
        {items.length === 0 && <p className="text-sm text-muted-foreground">You haven’t added any listings yet.</p>}
        {visibleItems.map(entry => <div key={entry.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border p-3 text-sm">
          <div className="min-w-0">
            <p className="break-words font-semibold">{entry.name}</p>
            <p className="text-sm text-muted-foreground">{availabilityLabel(entry.availabilityConfirmedAt)}</p>
            <span className={`ws-pill mt-1 ${entry.published && publicPage ? '' : 'ws-pill-quiet'}`}>{entry.moderationBlocked?'Restricted by FreshPick':!entry.published ? 'Unpublished' : publicPage ? 'Public' : 'Business page is private'}</span>
          </div>
          <div className="flex items-center gap-4">
            {entry.published && publicPage && <Link href={makerItemPath(supplier.makerHandle, entry.slug)} className={plain}>View public listing</Link>}
            <button type="button" disabled={busy} onClick={() => setItemEdit(entry.id)} className={`min-h-11 ${plain}`}>Edit<span className="sr-only"> {entry.name}</span></button>
          </div>
        </div>)}
        {items.length>20&&<nav aria-label="Listing pages" className="flex gap-3 items-center"><button type="button" disabled={itemPage<=1} onClick={()=>setItemPage(p=>p-1)}>Previous</button><span>Page {Math.min(itemPage,Math.ceil(items.length/20))} of {Math.ceil(items.length/20)}</span><button type="button" disabled={itemPage>=Math.ceil(items.length/20)} onClick={()=>setItemPage(p=>p+1)}>Next</button></nav>}
        {(itemEdit === 'new' || item) && <div className="space-y-4 border-t border-border pt-5">
          <h3 ref={itemEditorHeading} tabIndex={-1} className={heading}>{item ? `Edit ${item.name}` : venue ? 'New menu item' : 'New product'}</h3>
          <form key={itemEdit} onSubmit={submitItem} className="grid gap-4 md:grid-cols-2">
          <label className={label}>Item name<input name="name" className={fields} defaultValue={source?.name || ''} required minLength={2} maxLength={120} /></label>
          <label className={label}>Category
            <select name="kind" className={fields} defaultValue={item?.kind || 'Bakery'}>{(item && !foodKinds.some(k=>k===item.kind) ? [...foodKinds,item.kind] : foodKinds).map(kind => <option key={kind}>{kind}</option>)}</select><span className="text-xs font-normal text-muted-foreground">Choose the category that best describes your product or offering.</span>
          </label>
          <label className={`${label} md:col-span-2`}>Description<textarea name="description" className={fields} defaultValue={source?.description || ''} rows={3} required minLength={2} maxLength={2000} /></label>
          <label className={label}>Price (LKR, optional)
            <input name="price" type="number" min="0.01" step="0.01" max="9999999999.99" className={fields} defaultValue={source?.price && Number(source.price) > 0 ? source.price : ''} />
          </label>
          <label className={label}>Net weight per listed pack (grams)
            <input name="netGrams" type="number" min="1" max="1000000" step="1" className={fields} defaultValue={item?.netGrams ?? ''} />
            <span className="block text-sm font-normal">Optional. Use the weight covered by the price above. Leave blank for portions or volume only.</span>
          </label>
          <fieldset className="md:col-span-2 rounded-lg border p-3 space-y-2"><legend className="font-semibold text-sm">Business-declared dietary attributes</legend><p className="text-xs text-muted-foreground">Only select accurate attributes. These do not certify allergy safety or absence of cross-contact.</p>{dietaryTags.map(tag=><label className="flex gap-2 text-sm" key={tag}><input type="checkbox" name="dietaryTags" value={tag} defaultChecked={item?.dietaryTags?.includes(tag)}/>{dietaryLabels[tag]}</label>)}</fieldset>
          <label className={label}>Photo<input name="photo" type="file" accept="image/jpeg,image/png,image/webp,image/avif" className={fields} /></label>
          {sourceImage && <label className="flex items-center gap-2 text-sm md:col-span-2"><input name="removeImage" type="checkbox" /> Remove current photo</label>}
          <label className={label}>Availability
            <select className={fields} name="availability" defaultValue="">
              <option value="">{item ? 'Keep current status' : 'Ask customers to confirm'}</option>
              <option value="confirm">Confirm available today</option>
              <option value="clear">Clear confirmation</option>
            </select>
            <span className="block text-sm font-normal">Customers see the confirmation date for seven days. Editing other details won’t renew it.</span>
          </label>
          <label className="flex items-center gap-2 text-sm"><input name="madeToOrder" type="checkbox" defaultChecked={item?.madeToOrder ?? false} /> Accept enquiries any time (made to order)</label>
          <label className="flex items-center gap-2 text-sm"><input name="published" type="checkbox" disabled={item?.moderationBlocked} defaultChecked={item?.published ?? false} /> Publish item</label>
          <fieldset className="md:col-span-2 grid gap-4 md:grid-cols-2 rounded-xl border border-border p-4">
            <legend className="px-2 font-semibold">Customer enquiries and purchase links</legend>
            <p className="md:col-span-2 text-xs text-muted-foreground">Leave a contact field blank to use your public business profile details. Enter a different value only if this offering needs its own contact. These details are public when the offering is published.</p>
            <label className={label}>Product WhatsApp<input type="tel" name="contactWhatsApp" className={fields} maxLength={32} defaultValue={item?.contactWhatsApp||''} placeholder={supplier.makerWhatsApp||'+94'}/></label>
            <label className={label}>Product email<input type="email" name="contactEmail" className={fields} maxLength={254} defaultValue={item?.contactEmail||''} placeholder={supplier.businessPublicEmail||'Use business email'}/></label>
            <label className={label}>Product telephone<input type="tel" name="contactPhone" className={fields} maxLength={32} defaultValue={item?.contactPhone||''} placeholder={supplier.businessPublicPhone||'Use business telephone'}/></label>
            <label className={label}>Product website<input type="url" name="contactWebsite" className={fields} maxLength={2048} defaultValue={item?.contactWebsite||''} placeholder={supplier.businessWebsite||'https://'}/></label>
            <label className={`${label} md:col-span-2`}>External purchase link (optional)<input type="url" name="purchaseUrl" className={fields} maxLength={2048} defaultValue={item?.purchaseUrl||''} placeholder="https://"/><span className="text-xs font-normal text-muted-foreground">Customers buy directly on your website; FreshPick does not process this payment.</span></label>
          </fieldset>
          <div className="flex items-center gap-4 md:col-span-2">
            <button disabled={busy || needsReload} className={primary}>Save item</button>
            <button type="button" disabled={busy} onClick={() => {itemRequest.current=null;setItemEdit(null)}} className={plain}>Cancel</button>
          </div>
          </form>
        </div>}
      </section>

      <section hidden={tab !== 'Batches'} className={panel}>
        <h2 className={heading}>Post a batch</h2>
        {openItems.length === 0 ? <p className="text-sm text-muted-foreground">Publish an item to open preorders for a batch.</p> :
          <form onSubmit={submitBatch} className="grid gap-4 md:grid-cols-2">
            <label className={label}>Item<select name="itemId" className={fields}>{openItems.map(entry => <option key={entry.id} value={entry.id}>{entry.name}</option>)}</select></label>
            <label className={label}>Batch price (LKR)<input name="price" type="number" min="0.01" step="0.01" max="9999999999.99" className={fields} required /></label>
            <label className={label}>Preorder cutoff (Sri Lanka time)<input name="cutoff" type="datetime-local" className={fields} required /></label>
            <label className={label}>Ready at (Sri Lanka time)<input name="readyAt" type="datetime-local" className={fields} required /></label>
            <label className={`${label} md:col-span-2`}>Batch note<textarea name="note" className={fields} rows={2} maxLength={500} placeholder="e.g. Pickup from our Nawala kitchen" /></label>
            <div><button disabled={busy} className={primary}>Post batch</button></div>
          </form>}
        {items.flatMap(entry => entry.batches.map(batch => <div key={batch.id} className="flex flex-wrap justify-between gap-3 border-t border-border pt-3 text-sm">
          <span>{entry.name} · {formatMakerDate(batch.readyAt)} · {batch.soldOut ? 'Sold out' : entry.published ? 'Open' : 'Item hidden'}</span>
          <button type="button" disabled={busy} className={plain}
            onClick={() => void save(() => ({ action: 'batch-status', id: batch.id, soldOut: !batch.soldOut }), 'Batch availability updated.')}>
            {batch.soldOut ? 'Reopen batch' : 'Mark sold out'}
          </button>
        </div>))}
      </section>

      </>}
      <section hidden={tab !== 'Stories'} className={panel}>
        <h2 className={heading}>{story ? 'Edit article' : 'Write an article'}</h2>
        <form key={(story?.id || 'new-story')+':'+editorVersion} onSubmit={submitStory} className="grid gap-4">
          <label className={label}>Title<input name="title" className={fields} defaultValue={story?.title || ''} required minLength={3} maxLength={150} /></label>
          <label className={label}>Article topic<select name="category" className={fields} defaultValue={story?.category&&businessArticleTopics.some(t=>t===story.category)?story.category:""}><option value="">Choose a topic (optional)</option>{businessArticleTopics.map(t=><option key={t}>{t}</option>)}</select></label>
          <label className={label}>Short summary<textarea name="excerpt" className={fields} rows={2} defaultValue={story?.excerpt || ''} required minLength={3} maxLength={300} /></label>
          <MediaField name="articleCover" title="Article cover image" current={readArticleCover(story?.featuredImage)?.url} hint="Use a landscape photo relevant to the article."/><label className={label}>Cover image description<input name="articleCoverAlt" maxLength={200} className={fields} defaultValue={readArticleCover(story?.featuredImage)?.alt||""} placeholder="Describe what appears in the image"/></label>
          <ArticleEditor initial={story?.content||""} fieldClass={fields}/>
          {products && items.length > 0 && <fieldset className="space-y-2">
            <legend className="mb-2 text-sm font-semibold">Link up to 10 offerings (optional)</legend>
            {items.map(entry => <label key={entry.id} className="flex items-center gap-2 text-sm">
              <input name="itemIds" type="checkbox" value={entry.id} defaultChecked={story?.makerItems.some(tag => tag.itemId === entry.id)} /> {entry.name}{!entry.published && ' (hidden item)'}
            </label>)}
          </fieldset>}
          <label className="flex items-center gap-2 text-sm"><input name="published" type="checkbox" defaultChecked={story?.published ?? false} /> Publish article in the journal</label>
          <div className="flex items-center gap-4">
            <button disabled={busy} className={primary}>Save article</button>
            {story && <button type="button" disabled={busy} onClick={() => {storyRequest.current=null;setStoryEdit('')}} className={plain}>Cancel edit</button>}
          </div>
        </form>
        {stories.length>20&&<nav aria-label="Article pages" className="flex gap-3 items-center"><button type="button" disabled={storyPage<=1} onClick={()=>setStoryPage(p=>p-1)}>Previous</button><span>Page {Math.min(storyPage,Math.ceil(stories.length/20))} of {Math.ceil(stories.length/20)}</span><button type="button" disabled={storyPage>=Math.ceil(stories.length/20)} onClick={()=>setStoryPage(p=>p+1)}>Next</button></nav>}
        {visibleStories.map(entry => <div key={entry.id} className="flex flex-wrap justify-between gap-3 border-t border-border pt-3 text-sm">
          <span>{entry.title}{entry.category?' · '+entry.category:''} · {entry.published ? 'Published' : 'Draft'}</span>
          <div className="flex gap-4">
            {entry.published && supplier.makerPublished && <Link href={`${profilePath}/stories/${entry.slug}`} className={plain}>View</Link>}
            <button type="button" disabled={busy} onClick={() => setStoryEdit(entry.id)} className={plain}>Edit<span className="sr-only"> {entry.title}</span></button>
          </div>
        </div>)}
      </section>
    </>}
  </div>;
}
