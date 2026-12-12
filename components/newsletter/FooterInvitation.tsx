'use client';

import { breakfastTrailPath } from '@/lib/breakfastTrail';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';

export default function FooterInvitation({ children }: { children: ReactNode }) {
  const path = usePathname();
  // Keep email signup separate from personal records, trip planning and business registration.
  return ['/', '/newsletter', '/food-passport', breakfastTrailPath, '/for-businesses', '/join', '/dashboard/business-onboarding'].includes(path)
    ? null
    : children;
}
