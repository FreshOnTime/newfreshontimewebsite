'use client';

import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';

export default function FooterInvitation({children}: {children: ReactNode}) {
  const path = usePathname();
  // Both routes manage their own invitation, including the homepage CMS toggle.
  return path === '/' || path === '/newsletter' ? null : children;
}
