'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';

/** Hides staff tools from other accounts. The APIs behind these pages enforce the same rule themselves. */
export default function StaffOnly({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const pathname = usePathname();
  if (loading) return <p role="status" className="editorial-wrap py-12">Checking your access…</p>;
  if (user && (user.role === 'admin' || user.secondaryRoles?.includes('admin'))) return children;
  return <section className="editorial-wrap grid justify-items-start gap-4 py-12">
    <h1 className="font-heading text-3xl">{user ? 'This page is for FreshPick staff.' : 'Sign in to continue.'}</h1>
    <p>{user ? 'Your account does not have access to catalogue settings. You can manage your own business from your dashboard.' : 'You need a FreshPick staff account to open this page.'}</p>
    <Link className="fp-onboard-primary" href={user ? '/dashboard' : '/auth/login?redirect=' + encodeURIComponent(pathname)}>{user ? 'Go to your dashboard' : 'Sign in'}</Link>
  </section>;
}
