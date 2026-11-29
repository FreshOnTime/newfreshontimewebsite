'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowUpRight, BookOpen, MapPin, Store } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { AccountNavigation } from '@/components/account/AccountNavigation';
import BusinessWorkspaceGate from '@/components/makers/BusinessWorkspaceGate';

const memberLinks = [
  { title: 'Explore food departments', description: 'Find cafés, restaurants, bakeries and local food businesses.', href: '/explore', icon: MapPin },
  { title: 'Food journal', description: 'Read guides, comparisons and stories.', href: '/stories', icon: BookOpen },
  { title: 'List your business', description: 'Set up a public business page from your existing account.', href: '/dashboard/business-onboarding', icon: Store },
];

export default function Dashboard() {
  const { user, loading, logout } = useAuth();
  const router = useRouter();
  const admin = user?.role === 'admin' || user?.secondaryRoles?.includes('admin');

  useEffect(() => {
    if (loading) return;
    if (!user) router.replace('/auth/login?redirect=/dashboard');
    else if (admin) router.replace('/admin');
  }, [loading, user, admin, router]);

  if (loading || !user || admin) {
    return <p className="editorial-wrap py-12" role="status">Opening your account…</p>;
  }

  const maker = user.role === 'supplier';
  return (
    <div className="fp-dash editorial-wrap py-6 md:py-10">
      <header className="fp-workspace-hero">
        <p>{maker ? 'Business account' : 'Member account'}</p>
        <h1>{maker ? 'Your business studio.' : 'Your account'}</h1>
        <p>{maker ? 'Manage your public profile, listings, articles and serving updates.' : 'Manage your details, messages and saved picks.'}</p>
        <button type="button" onClick={async () => { await logout(); router.replace('/'); }} className="fp-workspace-secondary mt-4">Sign out</button>
      </header>

      <div className="mb-6 border-b border-border">
        <AccountNavigation />
      </div>

      {maker ? <BusinessWorkspaceGate /> : (
        <div className="fp-workspace-grid">
          {memberLinks.map(({ title, description, href, icon: Icon }) => (
            <Link key={href} href={href} className="fp-workspace-card">
              <Icon size={24} aria-hidden="true" />
              <h2 className="text-lg font-semibold">{title}</h2>
              <p className="text-sm text-muted-foreground">{description}</p>
              <small>Open <ArrowUpRight size={14} aria-hidden="true" /></small>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
