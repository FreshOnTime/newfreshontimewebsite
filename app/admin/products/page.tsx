import { Metadata } from 'next';
import { ProductsPage } from '@/components/admin/products/ProductsPage';

export const metadata: Metadata = {
  title: 'Store products | Admin Dashboard',
  description: 'Manage store inventory in the admin dashboard',
};

export default function Products() {
  return <ProductsPage />;
}
