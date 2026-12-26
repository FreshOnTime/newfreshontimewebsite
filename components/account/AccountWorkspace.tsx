'use client';

import { useEffect, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ArrowUpRight, Bell, Bookmark, Bot, Home, LogOut, MessageSquare, Settings, Heart, ClipboardList, BarChart3, Compass, Ticket, Inbox } from 'lucide-react';
import { WorkspaceFrame } from '@/components/workspace/WorkspaceFrame';
import { useAuth } from '@/contexts/AuthContext';
import { accountLink } from '@/lib/authNavigation';
import { useNewRequestCount } from '@/components/requests/useNewRequestCount';

const accountLinks = [
  { href: '/profile/messages', label: 'Messages', icon: MessageSquare },
  { href: '/profile/notifications', label: 'Notifications', icon: Bell },
  { href: '/profile', label: 'Account details', icon: Settings },
  { href: '/saved', label: 'Saved picks', icon: Bookmark },
];

function NewCount({ count }: { count?: number }) {
  return count ? <span className="fp-new-count">{count > 99 ? '99+' : count}<span className="sr-only"> new</span></span> : null;
}

export function AccountWorkspace({ section, children }: { section: string; children: ReactNode }) {
  const { user, loading, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  const newRequests = useNewRequestCount(user?.role === 'supplier' ? user._id : undefined);

  useEffect(() => {
    if (!loading && !user) router.replace(accountLink('/auth/login', pathname + window.location.search));
  }, [loading, user, pathname, router]);

  if (loading) return <div className="ws-loading" role="status"><h1 className="sr-only">{section}</h1>Opening your account…</div>;
  if (!user) return null;

  const admin = user.role === 'admin' || user.secondaryRoles?.includes('admin');
  const supplier = user.role === 'supplier';
  const home = admin ? '/admin' : '/dashboard';
  const homeLabel = admin ? 'Admin dashboard' : supplier ? 'Business studio' : 'Account home';
  const links = [{ href: home, label: homeLabel, icon: Home }, ...(supplier&&!admin?[{href:'/dashboard/requests',label:'Requests',icon:Inbox,count:newRequests},{href:'/profile/growth',label:'Growth & trade',icon:BarChart3}]:[]), {href:'/requests',label:supplier&&!admin?'My quote requests':'Food requests',icon:ClipboardList}, {href:'/following',label:'Following',icon:Heart}, {href:'/food-passport',label:'Food Passport',icon:Ticket}, ...accountLinks];

  return (
    <WorkspaceFrame
      home={home}
      label={supplier && !admin ? 'Business studio' : 'FreshPick account'}
      section={section}
      menuLabel="Account menu"
      menuTitle="Account navigation menu"
      navigation={dismiss => <nav className="ws-nav" aria-label="Account navigation">
        <div>
          <p className="ws-rail-label">Workspace</p>
          <ul>{links.map(({ href, label, icon: Icon, count }: { href: string; label: string; icon: typeof Home; count?: number }) => <li key={href}>
            <Link href={href} onClick={dismiss} aria-current={pathname === href ? 'page' : undefined} className="ws-nav-link">
              <Icon size={17} aria-hidden="true" /> {label}<NewCount count={count} />
            </Link>
          </li>)}</ul>
        </div>
        <div className="ws-nav-extra"><Link href="/food-guide" onClick={dismiss} className="ws-nav-link"><Compass size={17} aria-hidden="true" /> Food discovery</Link>
          <Link href="/profile/agent-access" onClick={dismiss} aria-current={pathname === '/profile/agent-access' ? 'page' : undefined} className="ws-nav-link"><Bot size={17} aria-hidden="true" /> AI assistant access</Link>
          <Link href="/" onClick={dismiss} className="ws-nav-link"><ArrowUpRight size={17} aria-hidden="true" /> View FreshPick</Link>
        </div>
      </nav>}
      mobileLinks={<nav aria-label="Account navigation">
        {links.map(({ href, label, count }: { href: string; label: string; count?: number }) => <Link key={href} href={href} aria-current={pathname === href ? 'page' : undefined}>{label}<NewCount count={count} /></Link>)}
      </nav>}
      actions={<>
        <Link href="/" className="ws-button ws-button-outline ws-site-action">View site <ArrowUpRight size={15} aria-hidden="true" /></Link>
        <button type="button" className="ws-button ws-button-icon ws-avatar" aria-label="Sign out" onClick={async () => {
          await logout();
          router.replace('/');
        }}><LogOut size={18} aria-hidden="true" /></button>
      </>}
    >{children}</WorkspaceFrame>
  );
}
