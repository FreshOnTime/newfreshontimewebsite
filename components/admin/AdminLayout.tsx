'use client';

import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { accountLink } from '@/lib/authNavigation';
import { useAuth } from '@/contexts/AuthContext';
import { AdminSidebar } from '@/components/admin/AdminSidebar';
import { AdminHeader } from '@/components/admin/AdminHeader';

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!loading) {
      if (!user) {
        router.replace(accountLink('/auth/login', pathname + window.location.search));
      } else if ((user.role !== 'admin' && !user.secondaryRoles?.includes('admin'))) {
        router.replace('/');
      }
    }
  }, [user, loading, pathname, router]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!user || (user.role !== 'admin' && !user.secondaryRoles?.includes('admin'))) {
    return null;
  }

  return (
    <div className="min-h-screen bg-brand-cream">
      <AdminSidebar />
      <div className="lg:pl-64">
        <AdminHeader />
        <div className="min-w-0 p-4 sm:p-6 xl:p-9">
          {children}
        </div>
      </div>
    </div>
  );
}
