import { Metadata } from 'next';
import { SuppliersPage } from '@/components/admin/suppliers/SuppliersPage';

export const metadata: Metadata = {
  title: 'Business directory | FreshPick Admin',
  description: 'Manage business records and account visibility',
};

export default function Suppliers() {
  return <SuppliersPage />;
}
