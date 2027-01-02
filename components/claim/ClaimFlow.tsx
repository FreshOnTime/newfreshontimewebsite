'use client';

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import Link from 'next/link';
import { CalendarDays, Check, MessageCircle, ShoppingBag } from 'lucide-react';
import ClaimGallery, { type ClaimPhoto } from './ClaimGallery';
import ListingMedia from '@/components/listings/ListingMedia';
import { claimBenefits } from '@/components/listings/ClaimBanner';
import { prospectListing } from '@/lib/listingView';
import { useAuth } from '@/contexts/AuthContext';
import { authenticatedApiFetch } from '@/lib/api/authenticated-fetch';
import { accountLink } from '@/lib/authNavigation';
import { requestOptionLabels, requestOptionValues, whatsAppNumber, type RequestOption } from '@/lib/requestOptions';

export type ClaimPreview = {
  photos?: ClaimPhoto[];
  id: string; name: string; category: string; area: string; description: string;
  links: { label: string; href: string }[];
};
export type ClaimValues = { name: string; area: string; description: string; whatsapp: string; options: RequestOption[] };
type Action = 'claim' | 'publish' | 'changes' | 'decline';
type Props = {
  /** A private link token, or the public listing ID from "Claim this business". */
  target: { token: string } | { listingId: string };
  preview: ClaimPreview;
  initial: ClaimValues;
  answered: Action | null;
  claimPending: boolean;
  publicPath: string | null;
};

const buttonLabels = { orders: 'Order on WhatsApp', bookings: 'Book a table', questions: 'Ask a question' } as const;
const buttonIcons = { orders: ShoppingBag, bookings: CalendarDays, questions: MessageCircle } as const;
const optionHints = { orders: 'Items, pickup or delivery, date and time', bookings: 'Date, time and number of people', questions: 'A short message' } as const;

export default function ClaimFlow({ target, preview, initial, answered, claimPending, publicPath }: Props) {
  const linked = 'token' in target;
  const path = linked ? '/claim/' + target.token : '/claim/listing/' + target.listingId;
  const endpoint = linked ? '/api/claim/' + target.token : '/api/claim/listing/' + encodeURIComponent(target.listingId);
  const draftKey = 'freshpick:claim-draft:' + (linked ? target.token : target.listingId);
  const { user, loading } = useAuth();
  const [step, setStep] = useState<'choose' | 'claim' | 'publish' | 'changes' | 'decline'>('choose');
  const [done, setDone] = useState<Action | null>(null);
  const [values, setValues] = useState(initial);
  const [extra, setExtra] = useState({ connection: '', contact: '', note: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const panel = useRef<HTMLDivElement>(null);
  const moved = useRef(false);

  // Returning from sign-in: put back everything that was typed.
  useEffect(() => {
    const query = new URLSearchParams(window.location.search);
    if (!linked && query.get('action') === 'remove') {
      moved.current = true;
      setStep('decline');
      return;
    }
    if (query.get('resume') !== 'claim') return;
    try {
      const draft = JSON.parse(localStorage.getItem(draftKey) ?? 'null');
      if (draft && Date.now() - draft.savedAt < 86400000) {
        setValues(draft.values);
        setExtra(draft.extra);
      }
    } catch { /* Storage is optional; the form starts from the listing again. */ }
    setStep('claim');
    moved.current = true;
  }, [draftKey, linked]);

  // Bring the next step into view on a phone, but never on first load.
  useEffect(() => {
    if (!moved.current) return;
    panel.current?.scrollIntoView({ block: 'start' });
    panel.current?.focus({ preventScroll: true });
  }, [step, done]);

  function go(next: typeof step) {
    moved.current = true;
    setError('');
    setDone(null);
    setStep(next);
  }

  function check(action: 'claim' | 'publish'): string | null {
    if (values.name.trim().length < 2) return 'Enter the business name.';
    if (values.area.trim().length < 2) return 'Enter the town or area.';
    if (!whatsAppNumber(values.whatsapp)) return 'Enter a WhatsApp number such as 077 123 4567.';
    if (!linked && action === 'claim' && extra.connection.trim().length < 10) return 'Explain how you are connected to this business.';
    return null;
  }

  async function send(action: Action) {
    if (busy) return;
    setBusy(true);
    setError('');
    const shared = { connection: linked ? undefined : extra.connection.trim() };
    const body = action === 'claim' || action === 'publish' ? { action, ...values, ...shared }
      : action === 'changes' ? { action, note: extra.note.trim(), ...shared, ...(linked ? {} : { contact: extra.contact }) }
        : { action, ...shared, ...(linked ? {} : { contact: extra.contact }) };
    try {
      const response = await authenticatedApiFetch(endpoint, { method: 'POST', body: JSON.stringify(body) });
      const data = await response.json().catch(() => null);
      if (!response.ok) throw new Error(data?.error || 'Unable to send. Please try again.');
      try { localStorage.removeItem(draftKey); } catch { /* Nothing to clear. */ }
      moved.current = true;
      setStep('choose');
      setDone(action);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Unable to send. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  function signIn(destination: '/auth/signup/customer' | '/auth/login') {
    const problem = check('claim');
    if (problem) { setError(problem); return; }
    try {
      localStorage.setItem(draftKey, JSON.stringify({ values, extra, savedAt: Date.now() }));
    } catch { /* The person can type the details again. */ }
    window.location.assign(accountLink(destination, path + '?resume=claim'));
  }

  function submitDetails(event: FormEvent) {
    event.preventDefault();
    const action = step as 'claim' | 'publish';
    const problem = check(action);
    if (problem) { setError(problem); return; }
    if (action === 'claim' && !user) { signIn('/auth/signup/customer'); return; }
    void send(action);
  }

  function submitMessage(event: FormEvent) {
    event.preventDefault();
    const action = step as 'changes' | 'decline';
    if (action === 'changes' && extra.note.trim().length < 3) { setError('Tell us what to change.'); return; }
    if (!linked && extra.connection.trim().length < 10) { setError('Explain how you are connected to this business.'); return; }
    if (!linked && !whatsAppNumber(extra.contact)) { setError('Enter a WhatsApp number so we can reply, such as 077 123 4567.'); return; }
    void send(action);
  }

  const set = <K extends keyof ClaimValues>(key: K, value: ClaimValues[K]) => setValues(current => ({ ...current, [key]: value }));
  const state = done ?? (step === 'choose' ? (claimPending ? 'claim' : answered) : null);
  const buttonsShown = requestOptionValues.filter(option => values.options.includes(option));
  const connectionField = !linked && <Field label="How are you connected to this business?" hint="For example: I am the owner, and our Instagram page is @…">
    <textarea value={extra.connection} onChange={event => setExtra({ ...extra, connection: event.target.value })} rows={3} maxLength={1000} required />
  </Field>;

  return <div className="fp-claim">
    <p className="fp-claim-eyebrow">{linked ? 'We made a page for your business' : 'Claim this business'}</p>
    <article className="fp-claim-preview fpl-claim-preview" aria-label="Preview of your page">
      {linked && preview.photos?.length ? <ClaimGallery photos={preview.photos} /> : <div className="fpl-claim-cover">
        <ListingMedia listing={prospectListing({ id: preview.id, name: preview.name, category: preview.category, products: preview.description })} sizes="(max-width:600px) 100vw, 560px" priority />
      </div>}
      <div>
      <p className="fp-claim-badge">{publicPath ? 'Public page' : 'Preview · not public yet'}</p>
      <p className="fp-claim-category">{preview.category}</p>
      <h1>{preview.name}</h1>
      <p className="fp-claim-area">{preview.area || 'Sri Lanka'}</p>
      <p className="fp-claim-description">{preview.description || 'Add a short description of what you offer.'}</p>
      {preview.links.length > 0
        ? <ul className="fp-claim-links">{preview.links.map(link => <li key={link.label}><a href={link.href} target="_blank" rel="noopener noreferrer">{link.label}</a></li>)}</ul>
        : <p className="fp-claim-muted">No website or social link yet.</p>}
      {buttonsShown.length > 0 && <div className="fp-claim-sample">
        <p>With your WhatsApp number, customers can:</p>
        <ul>{buttonsShown.map(option => { const Icon = buttonIcons[option]; return <li key={option}><Icon size={17} aria-hidden="true" />{buttonLabels[option]}</li>; })}</ul>
      </div>}
      {publicPath && <Link href={publicPath} className="fp-claim-open">Open the public page</Link>}
      </div>
    </article>

    <div ref={panel} tabIndex={-1} className="fp-claim-panel">
      {state && <div className="fp-claim-status" role="status">
        <Check size={22} aria-hidden="true" />
        <div>
          {state === 'claim' && <><h2>Your claim is with us</h2><p>We will review your claim before giving you access. <Link href="/dashboard">Your FreshPick account</Link> will show it.</p></>}
          {state === 'publish' && <><h2>Thank you</h2><p>We will do a quick check and publish your page. You can still claim it with this link.</p></>}
          {state === 'changes' && <><h2>Got your changes</h2><p>We will update the page and be in touch.</p></>}
          {state === 'decline' && <><h2>{linked ? 'We will not list you' : 'Removal request received'}</h2><p>{linked ? 'Your page is hidden. You do not need to do anything else.' : 'We will check it and reply on WhatsApp.'}</p></>}
        </div>
      </div>}

      {step === 'choose' && <div className="fp-claim-actions">
        <button type="button" className="fp-request-button fp-request-primary" onClick={() => go('claim')}>{state === 'claim' ? 'Update my claim' : 'Claim my page'}</button>
        {linked && !publicPath && state !== 'claim' && state !== 'publish' &&
          <button type="button" className="fp-request-button" onClick={() => go('publish')}>Publish it for now, I’ll claim later</button>}
        <button type="button" className="fp-request-button" onClick={() => go('changes')}>Ask for changes</button>
        {state !== 'decline' && <button type="button" className="fp-claim-quiet" onClick={() => go('decline')}>Don’t list us</button>}
      </div>}
      {step === 'choose' && state !== 'decline' && <section className="fpl-claim-page-benefits" aria-labelledby="claim-benefits">
        <h2 id="claim-benefits">What you can do once you claim</h2>
        <ul>{claimBenefits.map(([Icon, text]) => <li key={text}><Icon size={19} aria-hidden="true" />{text}</li>)}</ul>
      </section>}

      {(step === 'claim' || step === 'publish') && <form className="fp-request-form" onSubmit={submitDetails} noValidate>
        <h2>{step === 'claim' ? 'Claim your page' : 'Publish your page'}</h2>
        <Field label="Your WhatsApp number" hint="Customers’ orders and questions go here.">
          <input type="tel" inputMode="tel" autoComplete="tel" placeholder="077 123 4567" value={values.whatsapp} onChange={event => set('whatsapp', event.target.value)} required maxLength={32} />
        </Field>
        <fieldset className="fp-claim-options">
          <legend>What can customers do?</legend>
          {requestOptionValues.map(option => <label key={option}>
            <input type="checkbox" checked={values.options.includes(option)}
              onChange={event => set('options', requestOptionValues.filter(value => value === option ? event.target.checked : values.options.includes(value)))} />
            <span><strong>{requestOptionLabels[option]}</strong><small>{optionHints[option]}</small></span>
          </label>)}
        </fieldset>
        <p className="fp-claim-muted">Check these and correct anything that is wrong.</p>
        <Field label="Business name"><input value={values.name} onChange={event => set('name', event.target.value)} required maxLength={120} autoComplete="organization" /></Field>
        <Field label="Town or area"><input value={values.area} onChange={event => set('area', event.target.value)} required maxLength={100} /></Field>
        <Field label="Description"><textarea value={values.description} onChange={event => set('description', event.target.value)} rows={3} maxLength={500} /></Field>
        {connectionField}
        {error && <p role="alert" className="fp-request-error">{error}</p>}
        {step === 'publish' || user
          ? <>
            {step === 'claim' && user && <p className="fp-claim-muted">Signed in as {user.firstName}. This account will manage the page.</p>}
            <button type="submit" className="fp-request-button fp-request-primary" disabled={busy}>{busy ? 'Sending…' : step === 'claim' ? 'Send my claim' : 'Publish my page'}</button>
          </>
          : <>
            <p className="fp-claim-muted">You need a FreshPick account to manage your page. What you typed is kept.</p>
            <button type="submit" className="fp-request-button fp-request-primary" disabled={loading}>Create an account and claim</button>
            <button type="button" className="fp-request-button" disabled={loading} onClick={() => signIn('/auth/login')}>I have an account. Sign in</button>
          </>}
        <button type="button" className="fp-claim-quiet" onClick={() => go('choose')}>Back</button>
      </form>}

      {(step === 'changes' || step === 'decline') && <form className="fp-request-form" onSubmit={submitMessage} noValidate>
        <h2>{step === 'changes' ? 'Ask for changes' : 'Don’t list us'}</h2>
        {step === 'changes'
          ? <Field label="What should we change?"><textarea value={extra.note} onChange={event => setExtra({ ...extra, note: event.target.value })} rows={4} maxLength={2000} required /></Field>
          : <p>{linked ? 'We will hide this page and will not add it again.' : 'We will check that you speak for the business, then remove the listing.'}</p>}
        {connectionField}
        {!linked && <Field label="Your WhatsApp number" hint="So we can reply.">
          <input type="tel" inputMode="tel" autoComplete="tel" placeholder="077 123 4567" value={extra.contact} onChange={event => setExtra({ ...extra, contact: event.target.value })} required maxLength={32} />
        </Field>}
        {error && <p role="alert" className="fp-request-error">{error}</p>}
        <button type="submit" className="fp-request-button fp-request-primary" disabled={busy}>{busy ? 'Sending…' : step === 'changes' ? 'Send changes' : 'Yes, don’t list us'}</button>
        <button type="button" className="fp-claim-quiet" onClick={() => go('choose')}>Back</button>
      </form>}
    </div>
  </div>;
}

function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return <label className="fp-request-field"><span>{label}</span>{children}{hint && <small className="fp-request-hint">{hint}</small>}</label>;
}

