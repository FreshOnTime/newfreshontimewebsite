'use client';

import { useState } from 'react';
import { authenticatedApiFetch } from '@/lib/api/authenticated-fetch';

export default function VerificationNotice() {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  async function resend() {
    setBusy(true);
    try {
      const response = await authenticatedApiFetch('/api/auth/resend-verification', {
        method: 'POST', headers: { 'X-FreshPick-Action': 'verify-email' },
      });
      const data = await response.json();
      setMessage(data.message || 'Sign in again to request a link.');
    } catch {
      setMessage('Could not reach FreshPick. Please try again.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="ws-panel" aria-label="Email verification">
      <h2 className="ws-panel-title">Verify your email for account updates</h2>
      <p>Confirm your sign-in email to receive business application decisions. You can still check your dashboard.</p>
      <button type="button" className="fp26-action" disabled={busy} onClick={resend}>
        {busy ? 'Requesting…' : 'Resend verification email'}
      </button>
      <p role="status">{message}</p>
    </section>
  );
}
