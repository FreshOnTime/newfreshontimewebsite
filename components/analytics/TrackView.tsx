'use client';

import { useEffect } from 'react';
import { trackEvent, type AnalyticsEvent, type AnalyticsParams } from '@/lib/analytics';

/** Sends one event when a server-rendered page is shown, and again only if its values change. */
export default function TrackView({ event, params }: { event: AnalyticsEvent; params: AnalyticsParams }) {
  const key = JSON.stringify(params);
  useEffect(() => { trackEvent(event, JSON.parse(key)); }, [event, key]);
  return null;
}
