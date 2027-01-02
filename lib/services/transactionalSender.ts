// Keep the sender fixed. A request body must never select the From address.
export function transactionalKey() {
  if (process.env.TRANSACTIONAL_RESEND_API_KEY) return process.env.TRANSACTIONAL_RESEND_API_KEY;
  // Only the production FreshPick domain-scoped sending key can be shared.
  if (process.env.VERCEL_ENV === 'production' &&
      process.env.NEWSLETTER_FROM_EMAIL?.endsWith('@freshpick.lk')) {
    return process.env.NEWSLETTER_RESEND_API_KEY;
  }
}

type Mail = { id: string; recipient: string; subject: string; html: string; text: string | null };

export async function sendTransactional(row: Mail, key: string) {
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: 'Bearer ' + key,
      'Content-Type': 'application/json',
      'Idempotency-Key': 'freshpick-transaction-' + row.id,
    },
    body: JSON.stringify({
      from: 'FreshPick <hello@freshpick.lk>', reply_to: 'hello@freshpick.lk',
      to: [row.recipient], subject: row.subject, html: row.html, text: row.text || undefined,
    }),
    signal: AbortSignal.timeout(8000), cache: 'no-store',
  });
  if (!response.ok) throw Object.assign(new Error('Transactional email rejected'), { code: response.status });
  const result = await response.json();
  if (typeof result.id !== 'string' || !result.id) throw new Error('Missing provider message ID');
}
