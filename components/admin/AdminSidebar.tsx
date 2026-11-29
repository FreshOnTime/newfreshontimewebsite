'use client';

import Link from 'next/link';
import { LayoutDashboard, Users, Package, ShoppingCart, BarChart3, Building2, Tags, BookOpen, Layers, Handshake, ArrowUpRight, MessageSquare, Mail, Store, MapPin, Radio, Bell, ShieldCheck } from 'lucide-react';
const groups = [
  { name: 'Platform operations', items: [
    { name: 'Admin overview', href: '/admin', icon: LayoutDashboard },
    { name: 'Users', href: '/admin/users', icon: Users },
    { name: 'Business directory', href: '/admin/suppliers', icon: Store },
    { name: 'Product listings', href: '/admin/product-listings', icon: Package },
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
  { name: 'Shop catalog', href: '/admin/products', icon: Package },
  { name: 'Orders', href: '/admin/orders', icon: ShoppingCart },
  { name: 'Categories', href: '/admin/categories', icon: Tags },
  { name: 'Customers', href: '/admin/customers', icon: Users },
  { name: 'Subscriptions', href: '/admin/subscriptions', icon: Layers },
  { name: 'Collections', href: '/admin/collections', icon: Layers },
  { name: 'Newsletter archive', href: '/admin/newsletter', icon: Mail },
  { name: 'Store reports', href: '/admin/analytics', icon: BarChart3 },
  { name: 'Historical uploads', href: '/admin/supplier-uploads', icon: Layers },
];

function isActive(pathname: string, href: string) {
  return pathname === href || (href !== '/admin' && pathname.startsWith(href + '/'))
    || (href === '/admin/subscriptions' && pathname === '/admin/subscription-deliveries');
}

export function adminSection(pathname: string) {
  return [...groups.flatMap(group => group.items), ...shopTools].find(item => isActive(pathname, item.href))?.name ?? 'Administration';
}

export function AdminSidebar({ pathname, onNavigate }: { pathname: string; onNavigate?: () => void }) {
  return (
    <nav aria-label="Admin navigation" className="ws-nav">
      {groups.map(group => <div key={group.name}>
        <p className="ws-rail-label">{group.name}</p>
        <SidebarLinks items={group.items} pathname={pathname} onNavigate={onNavigate} />
      </div>)}
      <details key={pathname} open={shopTools.some(item => isActive(pathname, item.href))} className="ws-nav-extra">
        <summary>Shop records &amp; tools</summary>
        <SidebarLinks items={shopTools} pathname={pathname} onNavigate={onNavigate} />
      </details>
      <Link href="/" onClick={onNavigate} className="ws-nav-link">
        <ArrowUpRight size={17} aria-hidden="true" /> View FreshPick
      </Link>
    </nav>
  );
}

function SidebarLinks({ items, pathname, onNavigate }: {
  items: typeof shopTools; pathname: string; onNavigate?: () => void;
}) {
  return <ul>{items.map(({ href, name, icon: Icon }) => (
    <li key={href}>
      <Link href={href} onClick={onNavigate} aria-current={isActive(pathname, href) ? 'page' : undefined} className="ws-nav-link">
        <Icon size={17} aria-hidden="true" />{name}
      </Link>
    </li>
  ))}</ul>;
}
