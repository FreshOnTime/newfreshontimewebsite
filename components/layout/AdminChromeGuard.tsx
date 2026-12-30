'use client';

import type { ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import Wordmark from '@/components/brand/Wordmark';
import { SavedPicksProvider } from '@/components/makers/SavedPicks';
import { AuthProvider } from '@/contexts/AuthContext';
import { BagProvider } from '@/contexts/BagContext';
import { WishlistProvider } from '@/contexts/WishlistContext';
import { Navbar } from '@/components/layout/Navbar';
import { ModernMotion } from '@/components/makers/ModernMotion';
import AuthFrame from '@/components/layout/AuthFrame';

export default function AdminChromeGuard({ children, footer, productsReady }: { children: ReactNode; footer: ReactNode; productsReady: boolean }) {
  const pathname = usePathname() || '';
  const workspace = pathname === '/admin' || pathname.startsWith('/admin/');
  const authentication = pathname.startsWith('/auth/');
  const checkout = pathname === '/checkout';
  const publication = !authentication && !checkout && !/^\/(dashboard|profile|orders|bags|wishlist|subscriptions)(\/|$)/.test(pathname);
  const personalWorkspace = pathname === '/dashboard' || pathname === '/dashboard/requests' || pathname === '/profile' || pathname.startsWith('/profile/');
  if (pathname.startsWith('/claim/')) {
    return <AuthProvider><SavedPicksProvider><div className="freshpick-market flex min-h-screen flex-col" data-fp-theme="tasting-room">
      <header className="fp-claim-header"><Link href="/" aria-label="FreshPick home"><Wordmark className="text-[28px]" /></Link></header>
      <main id="main-content" className="flex-1">{children}</main>
    </div></SavedPicksProvider></AuthProvider>;
  }
  if (workspace || personalWorkspace) {
    return <AuthProvider><SavedPicksProvider><main id="main-content" className={workspace ? 'ws-root fp-admin' : 'ws-root'}>{children}</main></SavedPicksProvider></AuthProvider>;
  }
  return (
    <AuthProvider><SavedPicksProvider><BagProvider><WishlistProvider>
      <div className="freshpick-market flex min-h-screen flex-col" data-fp-theme={publication||authentication?"tasting-room":undefined}>
        <a href="#main-content" className="sr-only focus:not-sr-only focus:absolute focus:left-5 focus:top-2 focus:z-[100] focus:rounded-md focus:bg-primary focus:px-4 focus:py-3 focus:text-primary-foreground">Skip to content</a>
        <Navbar productsReady={productsReady} />
        <main id="main-content" className="flex-1 studio-content" data-publication={publication ? "true" : undefined}><ModernMotion/>{authentication ? <AuthFrame>{children}</AuthFrame> : children}</main>
        {checkout || authentication ? <footer className="editorial-wrap flex flex-wrap justify-between gap-4 border-t border-border py-6 text-xs text-muted-foreground"><span className="inline-flex items-center gap-2"><Wordmark /> · Colombo</span><nav aria-label="Checkout and account help" className="flex flex-wrap gap-5"><Link href="/contact">Need a hand?</Link><Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link></nav></footer> : footer}
      </div>
    </WishlistProvider></BagProvider></SavedPicksProvider></AuthProvider>
  );
}
