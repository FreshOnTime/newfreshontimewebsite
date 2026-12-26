'use client';

import { useEffect, useState } from 'react';
import { authenticatedApiFetch } from '@/lib/api/authenticated-fetch';

export const requestsChanged = 'freshpick:requests-changed';

/** New orders, bookings, questions and quote requests, for the menu. Zero until known. */
export function useNewRequestCount(owner: string | undefined) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (!owner) { setCount(0); return; }
    let active = true;
    const read = () => void authenticatedApiFetch('/api/business/requests?count=1', { cache: 'no-store' })
      .then(response => response.ok ? response.json() : null)
      .then(data => { if (active && typeof data?.newCount === 'number') setCount(data.newCount); })
      .catch(() => { /* The menu still works without a count. */ });
    read();
    const timer = window.setInterval(() => { if (document.visibilityState === 'visible') read(); }, 60000);
    window.addEventListener(requestsChanged, read);
    return () => { active = false; window.clearInterval(timer); window.removeEventListener(requestsChanged, read); };
  }, [owner]);
  return count;
}
