import { Metadata } from 'next';
import { ProductsPage } from '@/components/admin/products/ProductsPage';

export const metadata: Metadata = {
  title: 'Shop catalog | Admin Dashboard',
  description: 'Manage FreshPick shop inventory',
};

export default function Products() {
  return <ProductsPage />;
}
