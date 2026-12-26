'use client';

import Script from 'next/script';
import { usePathname, useSearchParams } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { flushWaitingEvents, safePageLocation, trackEvent, type AnalyticsEvent } from '@/lib/analytics';

declare global {
    interface Window {
        dataLayer?: unknown[];
        gtag: (command: string, target: unknown, config?: object) => void;
    }
}

function start(id: string) {
    if (typeof window.gtag === 'function') return;
    window.dataLayer = window.dataLayer || [];
    // gtag.js only accepts the real `arguments` object, not an array.
    window.gtag = function gtag() {
        // eslint-disable-next-line prefer-rest-params
        window.dataLayer!.push(arguments);
    };
    window.gtag('js', new Date());
    // Page views are sent below, once per page. Letting gtag send one too counted every first visit twice.
    window.gtag('config', id, { send_page_view: false });
}

export default function GoogleAnalytics({ GA_MEASUREMENT_ID }: { GA_MEASUREMENT_ID: string }) {
    const pathname = usePathname();
    const query = useSearchParams().toString();
    const lastPage = useRef<string | undefined>(undefined);

    // A collection URL (including a login redirect) contains a revocable bearer token.
    const privateLink = [pathname, new URLSearchParams(query).get('redirect') ?? ''].some(path => path.startsWith('/collections/') || path.startsWith('/claim/'));

    useEffect(() => {
        if (privateLink) return;
        start(GA_MEASUREMENT_ID);
        const page = safePageLocation(window.location.origin + pathname + (query ? '?' + query : ''));
        if (lastPage.current !== page) {
            const from = lastPage.current ?? (document.referrer ? safePageLocation(document.referrer) : '');
            lastPage.current = page;
            window.gtag('set', { page_location: page, page_referrer: from });
            window.gtag('event', 'page_view', { page_location: page, page_referrer: from, page_title: document.title });
        }
        flushWaitingEvents();
    }, [pathname, query, GA_MEASUREMENT_ID, privateLink]);

    // One listener serves every card, so cards stay plain server-rendered links.
    useEffect(() => {
        const onClick = (event: MouseEvent) => {
            const card = event.target instanceof Element ? event.target.closest<HTMLElement>('[data-track]') : null;
            if (!card) return;
            trackEvent(card.dataset.track as AnalyticsEvent, {
                item_id: card.dataset.trackItem, item_category: card.dataset.trackCategory,
                business_id: card.dataset.trackBusiness, category: card.dataset.trackValue,
            });
        };
        document.addEventListener('click', onClick);
        return () => document.removeEventListener('click', onClick);
    }, []);

    if (privateLink) return null;
    return <Script strategy="lazyOnload" src={`https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`} />;
}
