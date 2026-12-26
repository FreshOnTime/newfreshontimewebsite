import ListingWorkspace from '@/components/admin/ListingWorkspace';

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ListingWorkspace key={id} id={id} />;
}
