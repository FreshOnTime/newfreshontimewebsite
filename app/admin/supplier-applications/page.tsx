'use client';
import { offeringModelLabels, type OfferingModel } from '@/lib/offeringModel';
import { Suspense, useId, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { toast } from 'sonner';
import Link from 'next/link';
import { useAdminQueue } from '@/components/admin/useAdminQueue';
import { QueueFeedback, QueuePager } from '@/components/admin/QueueFeedback';
import { authenticatedApiFetch as apiFetch } from '@/lib/api/authenticated-fetch';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent } from '@/components/ui/card';
import {specialtyLabel} from '@/lib/businessSpecialties';
import {businessTypeLabel} from '@/lib/businessTypes';
import { Badge } from '@/components/ui/badge';
import { WorkspaceHero } from '@/components/workspace/WorkspaceContent';

interface Application {
  id: string;
  name: string;
  businessType?:string;
  businessSpecialties?:string[];
  offeringModel?:OfferingModel;
  businessOfferingLabels?:string[];
  contactName: string;
  city?: string | null;
  country?: string | null;
  email: string | null;
  phone: string;
  notes: string | null;
  proposedProducts: string[];
  applicationStatus: string;
  reviewNotes: string;
  applicantFeedback: string | null;
  reviewVersion: number;
  status?:string; makerPublished?:boolean; linkedAccounts?:number; verifiedAccounts?:number; reviewedAt?:string|null;
}

function ReviewCard({ application, saved }: { application: Application; saved: () => void }) {
  const [feedback, setFeedback] = useState(application.applicantFeedback ?? '');
  const [notes, setNotes] = useState(application.reviewNotes);
  const [status, setStatus] = useState(application.applicationStatus);
  const [confirmed,setConfirmed]=useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const saving = useRef(false);
  const approvalHintId = useId();

  const needsVerification = status === 'approved' && application.applicationStatus !== 'approved';
  const unchanged = status === application.applicationStatus && notes.trim() === application.reviewNotes.trim()
    && (status !== 'rejected' || feedback.trim() === (application.applicantFeedback ?? ''));
  const approvalIncomplete = needsVerification && (!confirmed || !notes.trim());
  const isRejecting = status === 'rejected' && application.applicationStatus !== 'rejected';

  async function save() {
    if (saving.current || busy || unchanged) return;
    if (approvalIncomplete) {
      setError('To approve this business, enter your review evidence and confirm that you checked its identity, ownership and contact details.');
      return;
    }
    saving.current = true;
    setBusy(true);
    setError('');
    try {
      const response = await apiFetch('/api/admin/supplier-applications', {
        method: 'PATCH',
        body: JSON.stringify({ id: application.id, version: application.reviewVersion, status, notes, confirmed, feedback: status === 'rejected' ? feedback : undefined }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.success || data.application?.applicationStatus !== status) throw new Error(data?.error || 'The review was not confirmed by the server. Refresh and try again.');
      toast.success(`${application.name}: application ${data.application.applicationStatus}.`);
      saved();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Unable to save review');
    } finally {
      saving.current = false;
      setBusy(false);
    }
  }

  return (
    <Card className="ws-card min-w-0">
      <CardContent className="min-w-0 space-y-5 pt-6">
        <div>
          <h2 className="text-xl font-semibold">{application.name}</h2><p className="text-xs font-semibold text-brand-green">{businessTypeLabel(application.businessType)}</p>
          {!!application.businessSpecialties?.length && <p className="mt-1 text-sm text-muted-foreground">{application.businessSpecialties.map(specialtyLabel).join(' · ')}</p>}
          <div className="mt-3 flex flex-wrap gap-2 text-xs"><Badge variant="outline">{application.applicationStatus==="pending"?"Awaiting review":application.applicationStatus}</Badge><Badge variant="outline">{application.makerPublished&&application.status==="active"&&application.applicationStatus==="approved"?"Page published":"Page private"}</Badge><Badge variant="outline">{application.linkedAccounts??0} linked account(s) · {application.verifiedAccounts??0} email verified</Badge></div><p className="mt-2 text-xs text-muted-foreground">Stored business record. A linked account does not establish the owner’s identity. {application.reviewedAt?"Previously reviewed.":"No recorded review yet."}</p><p className="mt-1 break-words text-sm text-muted-foreground">
            {[application.city,application.country].filter(Boolean).join(', ')}{(application.city||application.country)&&' · '}{application.contactName} · {application.phone}{application.email ? ` · ${application.email}` : ''}
          </p>
        </div>

        {application.offeringModel&&<p className="text-sm"><strong>Offers:</strong> {offeringModelLabels[application.offeringModel]}</p>}
        {!!application.businessOfferingLabels?.length && <section className="rounded-lg border border-border bg-secondary/40 p-4"><h3 className="text-sm font-semibold text-foreground">Declared offerings</h3><p className="mt-2 text-sm break-words">{application.businessOfferingLabels.join(" · ")}</p><p className="mt-2 text-xs text-muted-foreground">Review these specialties before approving the business.</p></section>}

        {!!application.notes && <section className="rounded-lg border border-border bg-secondary/40 p-4">
          <h3 className="text-sm font-semibold text-foreground">Proposed offerings</h3>
          {application.proposedProducts.length ? (
            <div className="mt-3 flex flex-wrap gap-2">
              {application.proposedProducts.map(product => (
                <Badge key={product} variant="secondary" className="max-w-full whitespace-normal text-left">
                  {product}
                </Badge>
              ))}
            </div>
          ) : (
            <p className="mt-2 text-sm text-muted-foreground">No product details supplied.</p>
          )}
          {application.notes && (
            <details className="mt-4">
              <summary className="cursor-pointer text-xs font-medium text-brand-green">View original supplier note</summary>
              <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-muted-foreground">{application.notes}</p>
            </details>
          )}
        </section>}

        <form onSubmit={event => { event.preventDefault(); void save(); }}>
          <fieldset disabled={busy} className="min-w-0 space-y-4">
            <label className="grid gap-2 text-sm font-medium">
              Application status
              <select
                aria-label="Application status"
                value={status}
                onChange={event => { setStatus(event.target.value); setConfirmed(false); setError(''); }}
                className="min-h-11 w-full min-w-0 rounded-lg border bg-background px-3 text-base"
              >
                {['pending','approved','rejected'].map(value => <option key={value} value={value}>{value}</option>)}
              </select>
            </label>
            <label className="block text-sm">
              Private review evidence / notes {needsVerification && <span className="text-destructive">(required for approval)</span>}
              <Textarea className="mt-2" maxLength={5000} value={notes} placeholder={needsVerification ? 'Record how you verified this business (e.g. owner contact and official page).' : 'Optional review notes'} onChange={event => { setNotes(event.target.value); setConfirmed(false); setError(''); }} />
            </label>
            {status === 'rejected' && <label className="block text-sm">
              Feedback visible to the applicant
              <Textarea required maxLength={600} className="mt-2" value={feedback}
                placeholder="Explain what to correct before resubmitting. Leave private evidence above."
                onChange={event => { setFeedback(event.target.value); setError(''); }} />
            </label>}
            {needsVerification&&<label className="flex min-h-11 gap-3 items-start rounded-lg border p-3 text-sm"><input className="mt-1 size-4 shrink-0" type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/> I checked the business identity, ownership and contact details and recorded the evidence above.</label>}<p className="text-xs leading-6 text-muted-foreground">
              Approval opens Business Studio for publishing. The business receives an in-app notification when the application status changes.
            </p>
            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
            {approvalIncomplete && <p id={approvalHintId} role="status" className="text-sm text-muted-foreground">Add review evidence and confirm the identity, ownership and contact checks to enable approval.</p>}
            {unchanged && !busy && <p className="text-xs text-muted-foreground">Change the status or review notes to enable Save review.</p>}
            <Button type="submit" variant={isRejecting?'destructive':'default'} className="w-full sm:w-auto" disabled={busy || unchanged || approvalIncomplete || (status === 'rejected' && !feedback.trim())} aria-describedby={approvalIncomplete?approvalHintId:undefined}>
              {busy ? 'Saving…' : needsVerification ? 'Approve business' : isRejecting ? 'Reject business' : 'Save review'}
            </Button>
          </fieldset>
        </form>
      </CardContent>
    </Card>
  );
}

export default function ApplicationsPage() {
  return <Suspense fallback={<p role="status">Loading applications…</p>}><ApplicationQueue /></Suspense>;
}

function ApplicationQueue() {
  const business = useSearchParams().get('business');
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('pending');
  const params = new URLSearchParams({ page: String(page), ...(business ? { id: business } : status ? { status } : {}) });
  const queue = useAdminQueue<Application>(`/api/admin/supplier-applications?${params}`, 'applications');

  return (
    <div className="ws-stack">
      <WorkspaceHero title="Business applications" description="Check ownership and contact details before giving a business access to publishing tools." action={
        <Link href="/admin/suppliers" className="ws-button ws-button-primary">Business directory</Link>
      } />
      <div className="ws-panel flex flex-wrap items-end justify-between gap-3">
        {business ? <Link className="text-sm text-brand-green underline" href="/admin/supplier-applications">Back to all applications</Link> : <label className="grid min-w-0 flex-1 gap-2 text-sm sm:flex-none">
          Review status
          <select
            aria-label="Review status filter"
            value={status}
            onChange={event => { setPage(1); setStatus(event.target.value); }}
            className="min-h-11 w-full min-w-0 rounded-lg border bg-background px-3 text-base"
          >
            <option value="">All</option>
            {['pending','approved','rejected'].map(value => <option key={value} value={value}>{value}</option>)}
          </select>
        </label>}
        <Button type="button" variant="outline" disabled={queue.loading} onClick={queue.reload}>{queue.loading?'Refreshing…':'Refresh'}</Button>
      </div>
      <QueueFeedback loading={queue.loading} error={queue.error} retry={queue.reload} />
      {!queue.loading && !queue.error && (
        <>
          <p role="status" className="text-sm">{queue.total} applications in this view</p>
          <div className="grid gap-5 xl:grid-cols-2">
            {queue.items.map(application => (
              <ReviewCard key={`${application.id}:${application.reviewVersion}`} application={application} saved={()=>{setPage(1);queue.reload()}} />
            ))}
          </div>
          {!queue.items.length && <p className="py-8 text-muted-foreground">No applications in this view.</p>}
          <QueuePager page={page} pages={queue.pages} change={setPage} />
        </>
      )}
    </div>
  );
}
