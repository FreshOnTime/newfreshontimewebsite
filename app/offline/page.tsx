"use client";

import Link from "next/link";
import { WifiOff, RefreshCw } from "lucide-react";

export default function OfflinePage() {
    return (
        <div className="fp26-shell fp-lost">
            <section>
                <p className="fp26-label"><WifiOff aria-hidden="true" size={18} /> No connection</p>
                <h1>You&apos;re offline.</h1>
                <p className="fp26-deck">
                    It looks like you&apos;ve lost your internet connection. Reconnect to see the latest items and batches from your makers.
                </p>
                <div className="fp-lost-actions">
                    <button type="button" className="fp26-action" onClick={() => window.location.reload()}>
                        Try again <RefreshCw aria-hidden="true" size={16} />
                    </button>
                    <Link href="/" className="fp26-textlink">Go home</Link>
                </div>
            </section>
        </div>
    );
}
