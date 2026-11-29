'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';

export function AccountNavigation() {
  const pathname = usePathname();
  const { user } = useAuth();
  const admin = user?.role === 'admin' || user?.secondaryRoles?.includes('admin');
  const home = admin ? { href: '/admin', label: 'Admin dashboard' } : {
    href: '/dashboard', label: user?.role === 'supplier' ? 'Business Studio' : 'Account home',
  };
  const links = [
    home,
    { href: '/profile', label: 'Account details' },
    { href: '/saved', label: 'Saved picks' },
    { href: '/profile/messages', label: 'Messages' },
    { href: '/profile/notifications', label: 'Notifications' },
  ];

  return (
    <nav aria-label="Account navigation" className="lux-account-nav flex flex-wrap gap-x-6 gap-y-1">
      {links.map(({ href, label }) => {
        const active = pathname === href;
        return <Link key={href} href={href} aria-current={active ? 'page' : undefined} className={`shrink-0 border-b-2 py-3 text-sm transition-colors ${active ? 'border-brand-green font-medium text-brand-green' : 'border-transparent text-muted-foreground hover:text-brand-green'}`}>{label}</Link>;
      })}
    </nav>
  );
}
