'use client';
import Link from 'next/link';
import { useState } from 'react';
import { authenticatedApiFetch } from '@/lib/api/authenticated-fetch';
import { trackAcquisition } from '@/lib/acquisitionAnalytics';

export default function FollowAlerts({ owner }: { owner: string }) {
  const [busy, setBusy] = useState(false),
    [notice, setNotice] = useState('');
  async function refresh() {
    setBusy(true);
    try {
      const response = await authenticatedApiFetch('/api/discovery/alerts/sync', {
        method: 'POST',
        body: JSON.stringify({ accountId: owner }),
      });
      const result = await response.json();
      if (!response.ok || result.accountId !== owner) throw Error();
      setNotice(
        result.created
          ? result.created + ' new alerts in Notifications.'
          : 'No new alerts for your current settings.',
      );
      trackAcquisition('alerts_refresh');
    } catch {
      setNotice('Could not check alerts. Please try again.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="rounded-2xl border border-border px-5 py-4">
      <h2 className="font-semibold">Updates from businesses you follow</h2>
      <p className="text-sm mt-1">
        Choose product, story or limited-batch alerts in Notifications. Only categories you enable send alerts.
      </p>
      <div className="mt-2 flex flex-wrap items-center gap-x-5">
        <Link className="fp26-textlink" href="/profile/notifications">
          Manage discovery alerts
        </Link>
        <button disabled={busy} className="min-h-11 underline" onClick={refresh}>
          {busy ? 'Checking…' : 'Check for new alerts'}
        </button>
      </div>
      <p className="text-sm" role="status">
        {notice}
      </p>
    </section>
  );
}
