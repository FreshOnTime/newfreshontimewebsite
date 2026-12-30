'use client';

import { useEffect } from 'react';
import { classifySource, sources } from '@/lib/discoveryAttribution';

let entry: string | undefined;
export function entrySource() {
  if (entry) return entry;
  const url = new URL(location.href);
  entry = classifySource(url, document.referrer);
  try {
    const key = 'freshpick:entry';
    const previous = sessionStorage.getItem(key);
    if (previous && sources.some(label => label === previous) &&
        entry === 'Direct / unknown' && document.referrer.startsWith(location.origin + '/')) {
      entry = previous;
    }
    sessionStorage.setItem(key, entry);
  } catch { /* Keep the in-memory category for this document. */ }
  return entry;
}

export function DiscoveryEntry() {
  useEffect(() => { entrySource(); }, []);
  return null;
}

export function browserId() {
  if (navigator.doNotTrack === '1' || ('globalPrivacyControl' in navigator && navigator.globalPrivacyControl)) return;
  try {
    const key = 'freshpick:discovery-browser';
    const [expires, id] = (localStorage.getItem(key) || '').split('|');
    if (Number(expires) > Date.now() && /^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(id)) return id;
    const fresh = crypto.randomUUID();
    localStorage.setItem(key, (Date.now() + 30 * 86400000) + '|' + fresh);
    return fresh;
  } catch { return undefined; }
}
