import { notFound } from 'next/navigation';
import prisma from '@/lib/prisma';
import ClaimFlow from '@/components/claim/ClaimFlow';
import ClaimNotice from '@/components/claim/ClaimNotice';
import { claimPreview } from '@/components/claim/claimPreview';
import { publicProspectWhere } from '@/lib/discovery';
import { defaultRequestOptions, knownRequestOptions } from '@/lib/requestOptions';
import { privateMetadata } from '@/lib/seo';

export const dynamic = 'force-dynamic';
export const metadata = { ...privateMetadata, title: 'Claim this business' };

/** The public "Claim this business" button leads here: the same steps, plus how the person is connected. */
export default async function PublicClaimPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const listing = await prisma.discoveryProspect.findFirst({ where: { ...publicProspectWhere, id } });
  if (!listing) notFound();
  if (listing.canonicalSupplierId) return <ClaimNotice title="Already claimed"><p>This business already manages its page. If that was not you, contact us.</p></ClaimNotice>;
  return <ClaimFlow
    target={{ listingId: listing.id }}
    preview={claimPreview(listing)}
    // Nothing anyone else submitted is shown to a public visitor.
    initial={{
      name: listing.name, area: listing.area ?? '', description: listing.products ?? '', whatsapp: '',
      options: listing.requestOptions.length ? knownRequestOptions(listing.requestOptions) : defaultRequestOptions(listing.category),
    }}
    answered={null}
    claimPending={false}
    publicPath={'/places/' + listing.id}
  />;
}
