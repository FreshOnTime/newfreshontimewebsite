'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Wordmark from '@/components/brand/Wordmark';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard, Users, Package, ShoppingCart, BarChart3, Building2, Tags, Menu,
  BookOpen, Layers, Handshake, ArrowUpRight, MessageSquare, Mail, Store, MapPin, Radio,
  Bell, ShieldCheck, ListChecks,
} from 'lucide-react';
import { Dialog, DialogContent, DialogTitle, DialogDescription, DialogTrigger } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';

const groups = [
  { name: 'Platform operations', items: [
    { name: 'Control centre', href: '/admin', icon: LayoutDashboard },
    { name: 'Users & access', href: '/admin/users', icon: Users },
    { name: 'Business listings', href: '/admin/business-listings', icon: ListChecks },
    { name: 'Business directory', href: '/admin/suppliers', icon: Store },
    { name: 'Business applications', href: '/admin/supplier-applications', icon: Building2 },
  ] },
  { name: 'Discovery & publishing', items: [
    { name: 'External listing review', href: '/admin/discovery-prospects', icon: MapPin },
    { name: 'Live vendors', href: '/admin/live-vendors', icon: Radio },
    { name: 'Journal articles', href: '/admin/blogs', icon: BookOpen },
    { name: 'Website pages', href: '/admin/site-pages', icon: Layers },
    { name: 'Food & Culture CMS', href: '/admin/discovery-content', icon: BookOpen },
  ] },
  { name: 'Community & support', items: [
    { name: 'Enquiry inbox', href: '/admin/enquiries', icon: MessageSquare },
    { name: 'Business enquiries', href: '/admin/business-leads', icon: Handshake },
    { name: 'Notifications', href: '/admin/notifications', icon: Bell },
    { name: 'Audit trail', href: '/admin/audit-logs', icon: ShieldCheck },
  ] },
];

const shopTools = [
  { name: 'Store products', href: '/admin/products', icon: Package },
  { name: 'Orders', href: '/admin/orders', icon: ShoppingCart },
  { name: 'Categories', href: '/admin/categories', icon: Tags },
  { name: 'Customers', href: '/admin/customers', icon: Users },
  { name: 'Subscriptions', href: '/admin/subscriptions', icon: Layers },
  { name: 'Collections', href: '/admin/collections', icon: Layers },
  { name: 'Newsletter archive', href: '/admin/newsletter', icon: Mail },
  { name: 'Store reports', href: '/admin/analytics', icon: BarChart3 },
  { name: 'Historical uploads', href: '/admin/supplier-uploads', icon: Layers },
];

export function AdminSidebar() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  useEffect(() => { setOpen(false); }, [pathname]);
  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 1024px)');
    const closeOnDesktop = () => { if (desktop.matches) setOpen(false); };
    desktop.addEventListener('change', closeOnDesktop);
    return () => desktop.removeEventListener('change', closeOnDesktop);
  }, []);

  return <>
    <aside aria-label="Administration" className="hidden lg:fixed lg:inset-y-0 lg:z-50 lg:flex lg:w-64 lg:flex-col border-r border-brand-green/10 bg-brand-cream px-6 overflow-y-auto">
      <SidebarContent pathname={pathname} />
    </aside>
    <div className="sticky top-0 z-40 flex items-center justify-between gap-4 border-b border-brand-green/10 bg-brand-cream px-4 py-3 sm:px-6 lg:hidden">
      <Link href="/admin" aria-label="Admin home"><Wordmark className="text-xl" /></Link>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <button type="button" className="inline-flex min-h-11 items-center gap-2 rounded-lg border bg-background px-3 text-sm font-semibold">
            <Menu className="h-5 w-5" aria-hidden="true" /> Admin menu
          </button>
        </DialogTrigger>
        <DialogContent className="left-0 top-0 block h-[100svh] max-h-none w-[min(320px,100vw)] max-w-none translate-x-0 translate-y-0 overflow-y-auto overscroll-contain rounded-none border-0 px-6 py-0 sm:max-h-none sm:rounded-none [&>button]:flex [&>button]:h-11 [&>button]:w-11 [&>button]:items-center [&>button]:justify-center [&>button]:right-2 [&>button]:top-2">
          <DialogTitle className="sr-only">Admin menu</DialogTitle>
          <DialogDescription className="sr-only">Users, businesses, publishing, support and store records.</DialogDescription>
          <SidebarContent pathname={pathname} onNavigate={() => setOpen(false)} />
        </DialogContent>
      </Dialog>
    </div>
  </>;
}

function SidebarContent({ pathname, onNavigate }: { pathname: string; onNavigate?: () => void }) {
  return <>
    <Link href="/admin" onClick={onNavigate} className="flex h-20 shrink-0 items-center text-xl font-bold tracking-tight text-brand-green"><Wordmark /></Link>
    <nav aria-label="Admin navigation" className="space-y-6 pb-8">
      {groups.map(group => (
        <div key={group.name}>
          <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">{group.name}</p>
          <SidebarLinks items={group.items} pathname={pathname} onNavigate={onNavigate} />
        </div>
      ))}
      <details key={pathname} open={shopTools.some(item => item.href === pathname) || pathname === '/admin/subscription-deliveries'} className="border-t border-border pt-3">
        <summary className="cursor-pointer py-2 text-xs font-semibold text-muted-foreground">Store records &amp; tools</summary>
        <SidebarLinks items={shopTools} pathname={pathname} onNavigate={onNavigate} />
      </details>
      <Link href="/" onClick={onNavigate} className="flex min-h-11 items-center justify-between border-t border-border pt-4 text-xs font-semibold uppercase text-brand-green">View FreshPick <ArrowUpRight className="h-4 w-4" aria-hidden="true" /></Link>
    </nav>
  </>;
}

function SidebarLinks({ items, pathname, onNavigate }: {
  items: typeof shopTools; pathname: string; onNavigate?: () => void;
}) {
  return <ul className="-mx-2 space-y-1">{items.map(item => {
    const active = pathname === item.href || (item.href !== '/admin' && pathname.startsWith(item.href + '/')) ||
      (item.href === '/admin/subscriptions' && pathname === '/admin/subscription-deliveries');
    return <li key={item.href}><Link href={item.href} onClick={onNavigate} aria-current={active ? 'page' : undefined}
      className={cn('flex min-h-11 items-center gap-3 rounded-xl px-3 py-2 text-sm font-semibold transition-colors',
        active ? 'bg-[#d9edc7] text-[#21452f]' : 'text-foreground hover:bg-brand-green/10 hover:text-brand-green')}>
      <item.icon className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />{item.name}
    </Link></li>;
  })}</ul>;
}
