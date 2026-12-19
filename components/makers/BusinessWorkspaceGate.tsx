'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, CircleCheck, Clock3, RefreshCw, ShieldCheck, Store } from 'lucide-react';
import { readWorkspace } from '@/lib/api/workspace-read';
import { WorkspaceHero } from '@/components/workspace/WorkspaceContent';
import MakerStudio from './MakerStudio';

type Status = { feedback?: string | null; state: 'not_submitted' | 'pending' | 'rejected' | 'inactive' | 'approved'; name: string | null };
const reviewStates = {
  not_submitted: { title: 'Complete your business application', detail: 'Add your business details so we can review your public page.', icon: Store },
  pending: { title: 'Application under review', detail: 'Your business application is with the FreshPick team. Publishing tools open when it is approved.', icon: Clock3 },
  rejected: { title: 'Application not approved', detail: 'Correct your application and submit it for a new review. Contact FreshPick if you need help.', icon: ShieldCheck },
  inactive: { title: 'Publishing disabled', detail: 'Your business is currently inactive. Contact FreshPick for help.', icon: ShieldCheck },
};

export default function BusinessWorkspaceGate() {
  const [data, setData] = useState<Status>();
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    readWorkspace<Status>('/api/suppliers/application-status', controller.signal)
      .then(value => { if (!controller.signal.aborted) setData(value); })
      .catch((failure: Error) => { if (!controller.signal.aborted) setError(failure.message); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [version]);

  if (!loading && !error && data?.state === 'approved') return <MakerStudio businessName={data.name} />;

  const state = data && data.state !== 'approved' ? reviewStates[data.state] : null;
  const Icon = state?.icon ?? Clock3;
  const refresh = () => {
    setLoading(true);
    setError('');
    setVersion(value => value + 1);
  };

  return (
    <div className="ws-stack">
      <WorkspaceHero title="Business studio" description={data?.name ?? 'Check your application and prepare to publish your business.'} />
      <div className="ws-columns">
        <section className="ws-panel ws-panel-tint" aria-labelledby="business-status">
          <span className="ws-icon mb-3"><Icon size={19} aria-hidden="true" /></span>
          <h2 id="business-status" className="ws-panel-title">{loading ? 'Checking your application…' : error ? 'Status unavailable' : state?.title}</h2>
          <p role={error ? 'alert' : 'status'} className="ws-note">
            {loading ? 'Loading your approval status.' : error || state?.detail}
          </p>
          {!loading && !error && data?.state === 'rejected' && data.feedback &&
            <p className="mt-3 whitespace-pre-wrap break-words rounded-lg bg-background p-4">{data.feedback}</p>}
          <div className="mt-4 flex flex-wrap gap-2">
            {!loading && !error && data?.state === 'rejected' &&
              <Link href="/dashboard/business-onboarding?complete=1" className="ws-button ws-button-dark">
                Revise application <ArrowRight size={16} aria-hidden="true" />
              </Link>}
            {!loading && !error && data?.state === 'not_submitted' && (
              <Link href="/dashboard/business-onboarding?complete=1" className="ws-button ws-button-dark">
                Complete application <ArrowRight size={16} aria-hidden="true" />
              </Link>
            )}
            {!loading && !error && data?.state === 'pending' && <Link href="/dashboard/business-onboarding?complete=1" className="ws-button ws-button-dark">Edit pending application <ArrowRight size={16} aria-hidden="true" /></Link>}
            <button type="button" disabled={loading} onClick={refresh} className="ws-button ws-button-outline">
              <RefreshCw size={16} aria-hidden="true" /> Refresh status
            </button>
          </div>
        </section>
        <section className="ws-panel" aria-labelledby="business-next">
          <h2 id="business-next" className="ws-panel-title">Application next steps</h2>
          <p className="ws-note flex items-center gap-2"><CircleCheck className="shrink-0" size={17} aria-hidden="true" /> FreshPick account created</p>
          <p className="ws-note mt-2">Check Notifications for updates. While you wait, prepare a photo of your food, prices and the contact details you want customers to see.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href="/profile/notifications" className="ws-button ws-button-outline">View notifications</Link>
            <Link href="/contact" className="ws-button ws-button-outline">Contact FreshPick</Link>
          </div>
        </section>
      </div>
    </div>
  );
}
