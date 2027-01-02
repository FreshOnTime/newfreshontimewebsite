'use client';

import VerificationNotice from '@/components/account/VerificationNotice';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { AccountWorkspace } from '@/components/account/AccountWorkspace';
import { MemberDashboard } from '@/components/account/MemberDashboard';
import BusinessWorkspaceGate from '@/components/makers/BusinessWorkspaceGate';

export default function Dashboard() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const admin = user?.role === 'admin' || user?.secondaryRoles?.includes('admin');

  useEffect(() => {
    if (loading) return;
    if (!user) router.replace('/auth/login?redirect=/dashboard');
    else if (admin) router.replace('/admin');
  }, [admin, loading, user, router]);

  if (loading || !user || admin) return <div className="ws-loading" role="status">Opening your account…</div>;

  const supplier = user.role === 'supplier';
  return (
    <AccountWorkspace section={supplier ? 'Publishing workspace' : 'Account home'}>
      {user.email && !user.managedAuth && user.isEmailVerified === false && <VerificationNotice key={user._id + user.email} />}
      {supplier ? <BusinessWorkspaceGate key={user._id} />
        : <MemberDashboard key={user._id} name={user.firstName} resumeBusiness={user.resumeBusinessOnboarding} />}
    </AccountWorkspace>
  );
}
