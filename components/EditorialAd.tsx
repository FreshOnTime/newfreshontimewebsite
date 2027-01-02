'use client';

import Script from 'next/script';
import { useEffect, useRef } from 'react';

// Manual unit only. Before enabling, configure consent, update the privacy
// notice and turn off site-wide Auto ads in AdSense.
export default function EditorialAd() {
  const unit = useRef<HTMLModElement>(null);
  const client = process.env.NEXT_PUBLIC_ADSENSE_CLIENT;
  const slot = process.env.NEXT_PUBLIC_ADSENSE_EDITORIAL_SLOT;
  const enabled = process.env.NEXT_PUBLIC_ADSENSE_ENABLED === 'true'
    && /^ca-pub-\d{16}$/.test(client ?? '')
    && /^\d{10}$/.test(slot ?? '');

  useEffect(() => {
    const element = unit.current;
    if (!enabled || !element || element.dataset.requested) return;
    element.dataset.requested = 'true';
    const host = window as Window & { adsbygoogle?: object[] };
    try {
      (host.adsbygoogle ??= []).push({});
    } catch {
      // A blocked ad must never interrupt reading.
      element.parentElement?.setAttribute('hidden', '');
    }
  }, [enabled]);

  if (!enabled) return null;
  return (
    <aside aria-label="Advertisement" className="mx-auto my-10 max-w-3xl text-center text-xs">
      <Script
        src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${client}`}
        strategy="lazyOnload"
        crossOrigin="anonymous"
        onError={() => unit.current?.parentElement?.setAttribute('hidden', '')}
      />
      <span>Advertisement</span>
      <ins ref={unit} className="adsbygoogle" style={{ display: 'block', minHeight: 100 }}
        data-ad-client={client} data-ad-slot={slot} data-ad-format="auto"
        data-full-width-responsive="true" />
    </aside>
  );
}
