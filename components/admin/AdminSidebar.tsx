'use client';

import Link from 'next/link';
import { BarChart3, MessageCircle, LayoutDashboard, Users, Package, Building2, BookOpen, Layers, ArrowUpRight, MessageSquare, Store, MapPin, Radio, ShieldCheck, Mail } from 'lucide-react';
const groups = [
  { name: 'Overview', items: [
    { name: 'Control centre', href: '/admin', icon: LayoutDashboard },
  ] },
  { name: 'Businesses & listings', items: [
    { name: 'Manage vendors', href: '/admin/vendors', icon: Store },
    { name: 'Business directory', href: '/admin/suppliers', icon: Store },
    { name: 'Business applications', href: '/admin/supplier-applications', icon: Building2 },
    { name: 'Product listings', href: '/admin/product-listings', icon: Package },
    { name: 'Independent listings', href: '/admin/discovery-prospects', icon: MapPin },
    { name: 'WhatsApp requests', href: '/admin/requests', icon: MessageCircle },
    { name: 'Pilot results', href: '/admin/pilot', icon: BarChart3 },
    { name: 'Live vendors', href: '/admin/live-vendors', icon: Radio },
  ] },
  { name: 'Content management', items: [
    { name: 'Journal articles', href: '/admin/blogs', icon: BookOpen },
    { name: 'Newsletter Studio', href: '/admin/newsletter', icon: Mail },
    { name: 'Food atlas, traditions & guides', href: '/admin/discovery-content', icon: BookOpen },
    { name: 'Website pages & SEO', href: '/admin/site-pages', icon: Layers },
  ] },
  { name: 'Platform management', items: [
    { name: 'User accounts & messages', href: '/admin/users', icon: Users },
    { name: 'Growth & intelligence', href: '/admin/growth', icon: Building2 },
    { name: 'Market intelligence', href: '/admin/market-prices', icon: BookOpen },
    { name: 'Support inbox & email', href: '/admin/enquiries', icon: MessageSquare },
    { name: 'Audit trail', href: '/admin/audit-logs', icon: ShieldCheck },
  ] },
];

type NavItems = (typeof groups)[number]['items'];

function isActive(pathname: string, href: string) {
  return pathname === href || (href !== '/admin' && pathname.startsWith(href + '/'))
    || (href === '/admin/subscriptions' && pathname === '/admin/subscription-deliveries');
}

export function adminSection(pathname: string) {
  return groups.flatMap(group => group.items).find(item => isActive(pathname, item.href))?.name ?? 'Administration';
}

export function AdminSidebar({ pathname, onNavigate }: { pathname: string; onNavigate?: () => void }) {
  return (
    <nav aria-label="Admin navigation" className="ws-nav">
      {groups.map(group => <div key={group.name}>
        <p className="ws-rail-label">{group.name}</p>
        <SidebarLinks items={group.items} pathname={pathname} onNavigate={onNavigate} />
      </div>)}
      <Link href="/" onClick={onNavigate} className="ws-nav-link">
        <ArrowUpRight size={17} aria-hidden="true" /> View FreshPick
      </Link>
    </nav>
  );
}

function SidebarLinks({ items, pathname, onNavigate }: {
  items: NavItems; pathname: string; onNavigate?: () => void;
}) {
  return <ul>{items.map(({ href, name, icon: Icon }) => (
    <li key={href}>
      <Link href={href} onClick={onNavigate} aria-current={isActive(pathname, href) ? 'page' : undefined} className="ws-nav-link">
        <Icon size={17} aria-hidden="true" />{name}
      </Link>
    </li>
  ))}</ul>;
}
