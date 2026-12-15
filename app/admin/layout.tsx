import { Suspense } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import { privateMetadata } from '@/lib/seo';
export const metadata = privateMetadata;
export default function Layout({ children }: { children: React.ReactNode }) { return <AdminLayout><Suspense fallback={<p role="status" className="p-6 text-sm">Loading workspace…</p>}>{children}</Suspense></AdminLayout>; }
