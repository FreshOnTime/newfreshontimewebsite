'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import { authenticatedApiFetch } from '@/lib/api/authenticated-fetch';
import { combinePassports, passportEntries } from '@/lib/passportSync';
import { readPassport, type PassportEntry } from '@/lib/foodPassport';
import { trackAcquisition } from '@/lib/acquisitionAnalytics';
import { usePassport } from './FoodPassport';

type Copy = { version: string; entries: PassportEntry[] };
export default function PassportSync() {
  const { user, loading } = useAuth();
  const owner = user?._id || user?.userId;
  if (loading) return null;
  return owner ? (
    <AccountSync key={owner} owner={owner} />
  ) : (
    <p>
      Guest stamps and notes stay in this browser.{' '}
      <Link href="/auth/login?redirect=/food-passport" className="underline">
        Sign in
      </Link>{' '}
      for a separate Passport you can sync.
    </p>
  );
}
function AccountSync({ owner }: { owner: string }) {
  const { entries, ready } = usePassport();
  const [copy, setCopy] = useState<Copy | null>();
  const [busy, setBusy] = useState(false),
    [notice, setNotice] = useState('');
  const [preferDevice, setPreferDevice] = useState(true);
  const [mode, setMode] = useState('merge');
  const merged = combinePassports(entries, copy?.entries ?? [], preferDevice);
  const next = mode === 'device' ? entries : mode === 'account' && copy ? copy.entries : merged.entries;
  async function sync(action: 'check' | 'save' | 'delete') {
    if (busy || !ready) return;
    if (action === 'delete' && !confirm('Delete the account copy? Stamps on your devices will stay.')) return;
    if (
      action === 'save' &&
      mode !== 'merge' &&
      !confirm(
        mode === 'device'
          ? 'Replace all stamps and notes on your account with this device’s copy?'
          : 'Replace all stamps and notes on this device with your account copy?',
      )
    )
      return;
    setBusy(true);
    setNotice('');
    try {
      const key = 'freshpick:passport:' + owner;
      const response = await authenticatedApiFetch(
        '/api/discovery/passport',
        action === 'check'
          ? { cache: 'no-store' }
          : {
              method: 'POST',
              body: JSON.stringify({
                accountId: owner,
                version: copy?.version ?? null,
                action,
                ...(action === 'save' ? { entries: next } : {}),
              }),
            },
      );
      const result = await response.json();
      if (!response.ok || result.accountId !== owner)
        throw Error(result.error || 'Check your account and try again.');
      if (result.copy) passportEntries.parse(result.copy.entries);
      setCopy(result.copy);
      setMode('merge');
      if (action === 'save') {
        // A different tab or an edit during the request must never lose local changes.
        try {
          if (JSON.stringify(readPassport(localStorage.getItem(key) || '[]')) !== JSON.stringify(entries))
            throw Error();
          localStorage.setItem(key, JSON.stringify(result.copy.entries));
          window.dispatchEvent(new Event('freshpick:passport'));
          trackAcquisition('passport_sync');
          setNotice('Both copies are up to date.');
        } catch {
          setNotice('Account updated. Device copy changed or could not be written. Sync again.');
        }
      } else if (action === 'delete') setNotice('Account copy deleted.');
    } catch (e) {
      setCopy(undefined);
      setNotice(e instanceof Error ? e.message : 'Try again.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <details className="rounded-2xl border border-border p-5">
      <summary className="cursor-pointer font-semibold">Sync across devices</summary>
      <div className="mt-3 space-y-3 text-sm">
        <p>
          Sync includes your private notes. Repeat on each device after changes. Combining copies keeps all stamps.
          To carry removals across devices, replace the account copy first, then use that copy on your other
          devices.
        </p>
        <button className="underline min-h-11" disabled={busy || !ready} onClick={() => sync('check')}>
          Check account copy
        </button>
        {copy !== undefined && (
          <>
            <p>
              {entries.length} on this device ·{' '}
              {copy ? copy.entries.length + ' on your account' : 'No account copy'} · {merged.entries.length}{' '}
              combined
            </p>
            {copy && (
              <label className="block">
                How to sync
                <select
                  className="mt-1 w-full rounded-lg border bg-background p-3"
                  disabled={busy}
                  value={mode}
                  onChange={(e) => setMode(e.target.value)}
                >
                  <option value="merge">Combine both copies</option>
                  <option value="device">Replace account with this device</option>
                  <option value="account">Replace device with account</option>
                </select>
              </label>
            )}
            {mode === 'merge' && merged.conflicts > 0 && (
              <label>
                {merged.conflicts} conflicting notes. Keep notes from{' '}
                <select
                  className="rounded border p-2"
                  value={preferDevice ? 'device' : 'account'}
                  onChange={(e) => setPreferDevice(e.target.value === 'device')}
                >
                  <option value="device">this device</option>
                  <option value="account">my account</option>
                </select>
              </label>
            )}
            {next.length > 200 ? (
              <p>Over 200 stamps. Reduce the number before syncing.</p>
            ) : (
              <button
                className="fp26-action"
                disabled={busy || (!next.length && mode === 'merge')}
                onClick={() => sync('save')}
              >
                Sync stamps and notes
              </button>
            )}
            {copy && (
              <button className="ml-3 min-h-11 underline" disabled={busy} onClick={() => sync('delete')}>
                Delete account copy
              </button>
            )}
          </>
        )}
        <p role="status">{busy ? 'Checking…' : notice}</p>
      </div>
    </details>
  );
}
