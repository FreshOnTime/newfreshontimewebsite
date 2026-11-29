import { ProductListingsPage } from '@/components/admin/products/ProductListingsPage';

export default async function Page({ searchParams }: { searchParams: Promise<{ business?: string; visibility?: string }> }) {
  const { business, visibility } = await searchParams;
  const businessId = typeof business === 'string' && business.length <= 128 ? business.trim() : '';
  const initialVisibility = visibility === 'public' ? visibility : '';
  return <ProductListingsPage key={JSON.stringify([businessId, initialVisibility])} business={businessId} initialVisibility={initialVisibility} />;
}
