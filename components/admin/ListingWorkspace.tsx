'use client';

import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import { authenticatedApiFetch } from '@/lib/api/authenticated-fetch';
import { intakeCategories } from '@/lib/prospectIntake';
import { requestOptionLabels, requestOptionValues, type RequestOption } from '@/lib/requestOptions';
import { formatColomboDateTime } from '@/lib/sriLankaTime';

type Details = { name: string; area: string; description: string; whatsapp: string; options: RequestOption[] };
type Claim = {
  id: string; status: string; source: string; evidence: string; reviewNotes: string; createdAt: string; updatedAt: string; details: Details | null;
  user: { firstName: string; lastName: string | null; email: string | null; phoneNumber: string | null; supplier: { id: string; name: string; makerHandle: string | null } | null };
};
type Data = {
  listing: {
    id: string; name: string; category: string; area: string | null; products: string | null; website: string | null; instagram: string | null;
    facebook: string | null; tiktok: string | null; whatsapp: string | null; requestOptions: RequestOption[]; labels: string[]; reviewStatus: string;
    ownerResponse: string | null; needsReview: boolean; messagedAt: string | null; respondedAt: string | null; updatedAt: string; reviewNotes: string;
  };
  link: { url: string; message: string; expiresAt: string | null; expired: boolean } | null;
  submission: { action: string; source: string; at: string; note?: string; connection?: string; contact?: string; details?: Details } | null;
  proposed: Details;
  claims: Claim[];
  supplier: { id: string; name: string; makerHandle: string | null; live: boolean } | null;
  blocker: string | null;
};
type Failure = { error: string; existing?: { id: string; name: string } };

const field = 'block min-h-11 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm font-normal';
const label = 'grid gap-1 text-sm font-semibold';
const answers: Record<string, string> = { claim: 'Claimed the page', publish: 'Publish it for now', changes: 'Asked for changes', decline: 'Don’t list us', declined: 'Don’t list us' };
const when = (value: string | null) => value ? formatColomboDateTime(value) : '';

export default function ListingWorkspace({ id }: { id: string }) {
  const endpoint = '/api/admin/discovery-prospects/' + encodeURIComponent(id);
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<Failure | null>(null);
  const [copied, setCopied] = useState(false);

  const load = useCallback(async () => {
    try {
      const response = await authenticatedApiFetch(endpoint, { cache: 'no-store' });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || 'Unable to load this listing.');
      setData(body);
      setError('');
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : 'Unable to load this listing.');
    }
  }, [endpoint]);
  useEffect(() => { void load(); }, [load]);

  async function send(method: 'POST' | 'PATCH', body: object, done: string) {
    if (busy) return false;
    setBusy(true);
    setFailure(null);
    try {
      const response = await authenticatedApiFetch(endpoint, { method, body: JSON.stringify(body) });
      const result = await response.json().catch(() => null);
      if (!response.ok) { setFailure(result ?? { error: 'Unable to save.' }); toast.error(result?.error || 'Unable to save.'); return false; }
      toast.success(done);
      await load();
      return true;
    } catch {
      toast.error('Unable to save. Check your connection.');
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      toast.success('Message copied');
    } catch {
      toast.error('Copying is blocked. Select the message and copy it.');
    }
  }

  if (!data) return <div className="max-w-4xl space-y-4">
    <Link href="/admin/discovery-prospects" className="underline">All listings</Link>
    {error ? <p role="alert">{error} <button type="button" className="underline" onClick={() => void load()}>Try again</button></p> : <p role="status">Loading listing…</p>}
  </div>;

  const { listing, link, submission, claims, supplier, proposed, blocker } = data;
  const pending = claims.filter(claim => claim.status === 'pending');
  const needsLink = ![listing.website, listing.instagram, listing.facebook, listing.tiktok].some(Boolean);
  const declined = listing.ownerResponse === 'declined';
  // A public listing returns here only while the owner's details are still waiting to be looked at.
  const readyToPublish = !pending.length && !supplier && !blocker && (listing.reviewStatus !== 'approved' || (listing.needsReview && listing.ownerResponse === 'publish' && !!submission?.details));

  return <div className="max-w-4xl space-y-5" aria-busy={busy}>
    <Link href="/admin/discovery-prospects" className="inline-flex min-h-11 items-center underline">All listings</Link>
    <header className="space-y-2">
      <h1 className="text-3xl font-semibold">{listing.name}</h1>
      <p>{listing.category} · {listing.area || 'Area not recorded'}</p>
      <p className="flex flex-wrap gap-2">
        <span className="ws-pill ws-pill-quiet">{listing.reviewStatus === 'approved' ? 'Public' : listing.reviewStatus === 'rejected' ? 'Hidden' : 'Private'}</span>
        {listing.labels.map(value => <span key={value} className="ws-pill">{value}</span>)}
        {needsLink && <span className="ws-pill ws-pill-quiet">Needs a link</span>}
        {listing.ownerResponse && <span className="ws-pill">{answers[listing.ownerResponse]}</span>}
      </p>
    </header>

    {supplier && <section className="ws-panel ws-panel-tint">
      <h2 className="ws-panel-title">Claimed: {supplier.name}</h2>
      {supplier.live && supplier.makerHandle
        ? <p>The page is live. <Link className="underline" href={'/makers/' + supplier.makerHandle}>Open it</Link>. The old address redirects there.</p>
        : <p>The business page is linked but not public yet.</p>}
    </section>}

    {!supplier && <section className="ws-panel space-y-3" aria-labelledby="outreach">
      <h2 id="outreach" className="ws-panel-title">Claim link</h2>
      {link ? <>
        <p className="text-sm">{link.expired ? 'This link has expired. Create a new one.' : `Works until ${when(link.expiresAt)}.`}{listing.messagedAt && ` Messaged ${when(listing.messagedAt)}.`}</p>
        {!link.expired && <>
          <pre className="whitespace-pre-wrap break-all rounded-lg bg-fp-canvas p-3 text-sm font-sans" data-testid="claim-message">{link.message}</pre>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="ws-button ws-button-primary" onClick={() => void copy(link.message)}>{copied ? 'Copied. Copy again' : 'Copy message'}</button>
            <button type="button" className="ws-button ws-button-outline" disabled={busy} onClick={() => void send('POST', { action: 'markMessaged' }, 'Marked as messaged')}>Mark as messaged</button>
            <a className="ws-button ws-button-outline" href={link.url} target="_blank" rel="noopener noreferrer">Open the page</a>
          </div>
        </>}
        <button type="button" className="min-h-11 text-sm underline" disabled={busy} onClick={() => { if (window.confirm('Create a new link? The current one stops working.')) void send('POST', { action: 'createLink' }, 'New link created'); }}>Create a new link</button>
      </> : <>
        <p className="text-sm">A private link lets the business see its page and answer. It lasts 30 days.</p>
        <button type="button" className="ws-button ws-button-primary" disabled={busy} onClick={() => void send('POST', { action: 'createLink' }, 'Claim link created')}>Create claim link</button>
      </>}
    </section>}

    {submission && !supplier && <section className="ws-panel space-y-1" aria-labelledby="answer">
      <h2 id="answer" className="ws-panel-title">Latest answer: {answers[submission.action]}</h2>
      <p className="text-sm">{when(submission.at)} · through {submission.source === 'link' ? 'the private link' : 'the public “Claim this business” button'}</p>
      {submission.note && <p className="whitespace-pre-wrap break-words"><strong>Changes asked for:</strong> {submission.note}</p>}
      {submission.connection && <p className="whitespace-pre-wrap break-words"><strong>Connection:</strong> {submission.connection}</p>}
      {submission.contact && <p><strong>Reply to:</strong> {submission.contact}</p>}
      {submission.source === 'public' && submission.action === 'decline' && <button type="button" className="ws-button ws-button-outline mt-2" disabled={busy}
        onClick={() => { if (window.confirm('Remove this listing? Only do this once you have checked the request comes from the business.')) void send('POST', { action: 'remove' }, 'Listing removed'); }}>Remove the listing</button>}
    </section>}

    {pending.map(claim => <section key={claim.id} className="ws-panel space-y-4" aria-label="Claim to approve">
      <h2 className="ws-panel-title">Claim to approve</h2>
      <dl className="grid gap-2 text-sm sm:grid-cols-2">
        <div><dt className="font-semibold">Who</dt><dd>{[claim.user.firstName, claim.user.lastName].filter(Boolean).join(' ')}</dd></div>
        <div><dt className="font-semibold">Account</dt><dd className="break-all">{claim.user.email || claim.user.phoneNumber || 'No contact recorded'}{claim.user.email && claim.user.phoneNumber ? ` · ${claim.user.phoneNumber}` : ''}</dd></div>
        <div><dt className="font-semibold">Came from</dt><dd>{claim.source === 'link' ? 'Private claim link' : claim.source === 'public' ? 'Public button. Check they really run this business.' : 'Claim form'}</dd></div>
        <div><dt className="font-semibold">Sent</dt><dd>{when(claim.updatedAt)}</dd></div>
        <div className="sm:col-span-2"><dt className="font-semibold">Evidence</dt><dd className="whitespace-pre-wrap break-words">{claim.evidence}</dd></div>
      </dl>
      {claim.user.supplier && <p className="rounded-lg bg-fp-mint p-3 text-sm">This account already has the business page “{claim.user.supplier.name}”. Approving links the listing to it. Nothing on that page is overwritten.</p>}
      <FinalCheck initial={claim.details ? { ...proposed, ...claim.details } : proposed} listing={listing} busy={busy} hasPage={!!claim.user.supplier} label="Approve claim"
        submit={details => send('POST', { action: 'approve', claimId: claim.id, version: claim.updatedAt, details }, 'Claim approved')}>
        {failure?.existing && <div role="alert" className="space-y-2 rounded-lg border p-3 text-sm">
          <p>{failure.error}</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="ws-button ws-button-primary" disabled={busy} onClick={() => void send('POST', { action: 'approve', claimId: claim.id, version: claim.updatedAt, details: claim.details ? { ...proposed, ...claim.details } : proposed, linkSupplierId: failure.existing!.id }, 'Linked to the existing page')}>Link to “{failure.existing.name}” and give this account access</button>
            <button type="button" className="ws-button ws-button-outline" disabled={busy} onClick={() => void send('POST', { action: 'approve', claimId: claim.id, version: claim.updatedAt, details: claim.details ? { ...proposed, ...claim.details } : proposed, createAnyway: true }, 'Claim approved')}>They are different. Create a separate page</button>
          </div>
        </div>}
      </FinalCheck>
      <form className="flex flex-wrap items-end gap-2 border-t pt-3" onSubmit={event => { event.preventDefault(); void send('POST', { action: 'reject', claimId: claim.id, notes: String(new FormData(event.currentTarget).get('notes')) }, 'Claim rejected'); }}>
        <label className={label + ' min-w-0 flex-1'}>Reason for rejecting<input name="notes" className={field} required minLength={3} maxLength={1000} /></label>
        <button type="submit" className="ws-button ws-button-outline" disabled={busy}>Reject claim</button>
      </form>
    </section>)}

    {readyToPublish && <section className="ws-panel space-y-4" aria-labelledby="publish">
      <h2 id="publish" className="ws-panel-title">Final check</h2>
      <p className="text-sm">{listing.ownerResponse === 'publish' ? 'The owner asked you to publish this for now. They can claim it later.' : 'Check the details before this listing goes public.'}</p>
      <FinalCheck initial={proposed} listing={listing} busy={busy} label="Publish listing"
        submit={details => send('POST', { action: 'publish', version: listing.updatedAt, details }, 'Listing published')} />
    </section>}
    {!supplier && !pending.length && blocker && <p className="rounded-lg border p-4 text-sm">{blocker}</p>}
    {!supplier && listing.reviewStatus === 'approved' && <p className="text-sm">Public at <Link className="underline" href={'/places/' + listing.id}>/places/{listing.id}</Link>.</p>}

    <EditListing key={listing.updatedAt} listing={listing} busy={busy} save={values => send('PATCH', { version: listing.updatedAt, ...values }, 'Listing saved')} />

    {claims.some(claim => claim.status !== 'pending') && <section className="ws-panel">
      <h2 className="ws-panel-title">Earlier claims</h2>
      <ul className="space-y-1 text-sm">{claims.filter(claim => claim.status !== 'pending').map(claim => <li key={claim.id}>{claim.user.firstName} · {claim.status}{claim.reviewNotes && ` · ${claim.reviewNotes}`}</li>)}</ul>
    </section>}
    {failure && !failure.existing && <p role="alert" className="text-destructive">{failure.error}</p>}
    {!declined && !supplier && <button type="button" className="min-h-11 text-sm underline" disabled={busy}
      onClick={() => { if (window.confirm('Hide this listing and record that the business asked not to be listed?')) void send('POST', { action: 'remove' }, 'Listing removed'); }}>The business asked not to be listed</button>}
  </div>;
}

/** What is about to be published. Differences from the current listing are called out. */
function FinalCheck({ initial, listing, busy, hasPage = false, label: action, submit, children }: {
  initial: Details; listing: Data['listing']; busy: boolean; hasPage?: boolean; label: string; submit: (details: Details) => Promise<boolean>; children?: ReactNode;
}) {
  const [values, setValues] = useState(initial);
  const was = { name: listing.name, area: listing.area ?? '', description: listing.products ?? '', whatsapp: listing.whatsapp ?? '' };
  const input = (key: keyof typeof was, title: string, wide = false, required = false) => <label className={label + (wide ? ' sm:col-span-2' : '')}>{title}
    <input className={field} value={values[key]} required={required} maxLength={key === 'description' ? 500 : 120} onChange={event => setValues({ ...values, [key]: event.target.value })} />
    {was[key] !== values[key] && <span className="text-xs font-normal text-muted-foreground">Listing currently says: {was[key] || 'nothing'}</span>}
  </label>;
  return <form className="space-y-3" onSubmit={event => { event.preventDefault(); void submit(values); }}>
    {hasPage ? <p className="text-sm">WhatsApp {values.whatsapp || 'not given'} · {values.options.map(option => requestOptionLabels[option]).join(', ') || 'no buttons'}. These fill empty fields only.</p> : <div className="grid gap-3 sm:grid-cols-2">
      {input('name', 'Name', false, true)}{input('area', 'Area', false, true)}{input('description', 'Description', true)}{input('whatsapp', 'WhatsApp number')}
      <Options value={values.options} onChange={options => setValues({ ...values, options })} />
    </div>}
    {children}
    <button type="submit" className="ws-button ws-button-primary" disabled={busy}>{busy ? 'Saving…' : action}</button>
  </form>;
}

function Options({ value, onChange }: { value: RequestOption[]; onChange: (value: RequestOption[]) => void }) {
  return <fieldset className="text-sm"><legend className="font-semibold">Customers can</legend>
    <div className="flex flex-wrap gap-4">{requestOptionValues.map(option => <label key={option} className="inline-flex min-h-11 items-center gap-2">
      <input type="checkbox" checked={value.includes(option)} onChange={event => onChange(requestOptionValues.filter(v => v === option ? event.target.checked : value.includes(v)))} />{requestOptionLabels[option]}
    </label>)}</div>
  </fieldset>;
}

function EditListing({ listing, busy, save }: { listing: Data['listing']; busy: boolean; save: (values: Record<string, unknown>) => Promise<boolean> }) {
  const [options, setOptions] = useState<RequestOption[]>(listing.requestOptions);
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    void save({ ...Object.fromEntries(['name', 'category', 'area', 'description', 'website', 'instagram', 'facebook', 'tiktok', 'whatsapp'].map(key => [key, String(form.get(key) ?? '')])), options });
  }
  const categories: string[] = intakeCategories.some(category => category === listing.category) ? [...intakeCategories] : [listing.category, ...intakeCategories];
  return <details className="ws-panel" open={!listing.website && !listing.instagram && !listing.facebook}>
    <summary className="min-h-11 cursor-pointer font-semibold">Edit listing</summary>
    <form onSubmit={submit} className="mt-3 grid gap-3 sm:grid-cols-2">
      <label className={label}>Name<input name="name" className={field} defaultValue={listing.name} required minLength={2} maxLength={120} /></label>
      <label className={label}>Category<select name="category" className={field} defaultValue={listing.category}>{categories.map(category => <option key={category}>{category}</option>)}</select></label>
      <label className={label}>Area<input name="area" className={field} defaultValue={listing.area ?? ''} maxLength={100} /></label>
      <label className={label}>WhatsApp number<input name="whatsapp" type="tel" className={field} defaultValue={listing.whatsapp ?? ''} maxLength={32} placeholder="077 123 4567" /></label>
      <label className={label + ' sm:col-span-2'}>Description<textarea name="description" className={field} rows={3} defaultValue={listing.products ?? ''} maxLength={500} /></label>
      <label className={label}>Website<input name="website" type="url" className={field} defaultValue={listing.website ?? ''} maxLength={500} /></label>
      <label className={label}>Instagram<input name="instagram" type="url" className={field} defaultValue={listing.instagram ?? ''} maxLength={500} /></label>
      <label className={label}>Facebook<input name="facebook" type="url" className={field} defaultValue={listing.facebook ?? ''} maxLength={500} /></label>
      <label className={label}>TikTok<input name="tiktok" type="url" className={field} defaultValue={listing.tiktok ?? ''} maxLength={500} /></label>
      <Options value={options} onChange={setOptions} />
      <div className="sm:col-span-2"><button type="submit" className="ws-button ws-button-primary" disabled={busy}>Save changes</button></div>
    </form>
  </details>;
}
