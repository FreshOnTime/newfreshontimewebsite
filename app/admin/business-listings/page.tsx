import BusinessListings from '@/components/admin/BusinessListings';

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ business?: string | string[]; visibility?: string | string[] }>;
}) {
  const { business, visibility } = await searchParams;
  const businessId = typeof business === 'string' ? business : undefined;
  const initialVisibility = visibility === 'public' || visibility === 'hidden' ? visibility : 'all';
  return <BusinessListings key={JSON.stringify([businessId, initialVisibility])} businessId={businessId} initialVisibility={initialVisibility} />;
}
