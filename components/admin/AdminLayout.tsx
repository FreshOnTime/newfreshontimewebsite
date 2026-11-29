'use client';

import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { accountLink } from '@/lib/authNavigation';
import { useAuth } from '@/contexts/AuthContext';
import { AdminSidebar, adminSection } from '@/components/admin/AdminSidebar';
import { AdminHeader } from '@/components/admin/AdminHeader';
import { WorkspaceFrame } from '@/components/workspace/WorkspaceFrame';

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
      <div className="ws-loading" role="status">Opening administration…</div>
    );
  }

  if (!user || (user.role !== 'admin' && !user.secondaryRoles?.includes('admin'))) {
    return null;
  }

  return (
    <WorkspaceFrame
      home="/admin"
      label="FreshPick admin"
      section={adminSection(pathname)}
      menuLabel="Admin menu"
      menuTitle="Admin navigation"
      navigation={dismiss => <AdminSidebar pathname={pathname} onNavigate={dismiss} />}
      actions={<AdminHeader />}
    >
      {children}
    </WorkspaceFrame>
  );
}
