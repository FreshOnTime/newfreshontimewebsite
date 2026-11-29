'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowUpRight, Bell, BookOpen, Bookmark, MapPin, MessageSquare, Settings, Store } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import BusinessWorkspaceGate from '@/components/makers/BusinessWorkspaceGate';

const accountLinks = [
  { title: 'Account settings', href: '/profile', icon: Settings, description: 'Update your personal details and contact information.' },
  { title: 'Messages', href: '/profile/messages', icon: MessageSquare, description: 'Read messages from the FreshPick team.' },
  { title: 'Notifications', href: '/profile/notifications', icon: Bell, description: 'Read FreshPick announcements and account updates.' },
];
const memberLinks = [
  { title: 'Saved picks', href: '/saved', icon: Bookmark, description: 'Revisit discoveries saved in this browser.' },
  { title: 'Explore food businesses', href: '/explore', icon: MapPin, description: 'Find cafés, restaurants, bakeries and local food makers.' },
  { title: 'Food journal', href: '/stories', icon: BookOpen, description: 'Read guides, comparisons and stories.' },
  { title: 'List your business', href: '/dashboard/business-onboarding', icon: Store, description: 'Set up a business page from your existing account.' },
];

export default function Dashboard() {
  const { user, loading, logout } = useAuth();
  const router = useRouter();
  const admin = user?.role === 'admin' || user?.secondaryRoles?.includes('admin');
  const supplier = user?.role === 'supplier';

  useEffect(() => {
    if (loading) return;
    if (!user) router.replace('/auth/login?redirect=/dashboard');
    if (admin) router.replace('/admin');
  }, [admin, loading, user, router]);

  if (loading || !user || admin) return <p className="editorial-wrap py-12" role="status">Opening your account…</p>;

  return <div className="fp-dash editorial-wrap space-y-8 py-6 md:py-10">
    <header className="fp-workspace-hero">
      <h1>{supplier ? 'Business studio' : 'Your FreshPick account'}</h1>
      <p>{supplier ? 'Manage your business page, listings, articles and serving updates.' : 'Find your saved picks, messages and account settings.'}</p>
      <button type="button" onClick={async () => { await logout(); router.replace('/'); }} className="fp-workspace-secondary mt-4">Sign out</button>
    </header>
    {supplier ? <>
      <nav aria-label="Business account links" className="flex flex-wrap gap-3">
        {accountLinks.map(({ title, href, icon: Icon }) => <Link key={href} href={href} className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-brand-green/20 bg-background px-4 text-sm font-semibold text-brand-green">
          <Icon aria-hidden="true" size={16} /> {title}
        </Link>)}
      </nav>
      <BusinessWorkspaceGate />
    </> : <div className="fp-workspace-grid">
      {[memberLinks[0], ...accountLinks, ...memberLinks.slice(1)].map(({ title, description, href, icon: Icon }) => <Link href={href} key={href} className="fp-workspace-card">
        <Icon size={24} aria-hidden="true" />
        <h2 className="text-lg font-semibold">{title}</h2>
        <p className="text-sm text-muted-foreground">{description}</p>
        <small>Open <ArrowUpRight size={14} aria-hidden="true" /></small>
      </Link>)}
    </div>}
  </div>;
}
