'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Compass, Heart, House, ShoppingBasket, UserRound } from 'lucide-react';

export const mobileShortcuts = [
  { label: 'Home', href: '/', icon: House },
  { label: 'Explore', href: '/discover', icon: Compass },
  { label: 'Products', href: '/food-products', icon: ShoppingBasket },
  { label: 'Saved', href: '/saved', icon: Heart },
  { label: 'You', href: '/dashboard', icon: UserRound },
];

/** Phone navigation, fixed within thumb reach. Tablets keep the strip under the header. */
export default function BottomNav() {
  const pathname = usePathname();
  return <nav aria-label="Quick navigation" className="fp-bottom-nav md:hidden">
    {mobileShortcuts.map(({ href, label, icon: Icon }) => <Link key={href} href={href}
      aria-current={pathname === href ? 'page' : undefined}
      aria-label={label === 'You' ? 'You: your account' : undefined}>
      <Icon size={21} strokeWidth={1.75} aria-hidden="true" />{label}
    </Link>)}
  </nav>;
}
