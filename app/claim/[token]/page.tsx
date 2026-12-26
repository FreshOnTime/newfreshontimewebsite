import Link from 'next/link';
import type { Metadata } from 'next';
import { cache } from 'react';
import prisma from '@/lib/prisma';
import ClaimFlow from '@/components/claim/ClaimFlow';
import ClaimNotice from '@/components/claim/ClaimNotice';
import { claimPreview } from '@/components/claim/claimPreview';
import { claimLinkExpired, readClaimToken } from '@/lib/claimLink';
import { readSubmission } from '@/lib/claimService';
import { publicMakerWhere } from '@/lib/makers';
import { defaultRequestOptions, knownRequestOptions } from '@/lib/requestOptions';
import { privateMetadata } from '@/lib/seo';

export const dynamic = 'force-dynamic';

// Reading only. WhatsApp opens this page to build a preview, so nothing here records an answer.
const find = cache(async (token: string) => {
  const linkId = readClaimToken(token);
  return linkId ? prisma.discoveryProspect.findUnique({ where: { claimLinkId: linkId } }) : null;
});

export async function generateMetadata({ params }: { params: Promise<{ token: string }> }): Promise<Metadata> {
  const listing = await find((await params).token);
  const title = listing && !claimLinkExpired(listing.claimLinkExpiresAt) ? `${listing.name} on FreshPick` : 'Claim your FreshPick page';
  const description = 'We made a page for your business. Have a look and claim it in about two minutes.';
  // same-origin keeps the private link out of the referrer sent to other sites.
  return { ...privateMetadata, title: { absolute: title }, description, referrer: 'same-origin', openGraph: { title, description, siteName: 'FreshPick' } };
}

export default async function ClaimLinkPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const listing = await find(token);
  if (!listing) return <ClaimNotice title="This link is not valid"><p>It may have been replaced by a newer one. Ask us to send it again.</p></ClaimNotice>;

  if (listing.canonicalSupplierId) {
    const supplier = await prisma.supplier.findFirst({ where: { ...publicMakerWhere, id: listing.canonicalSupplierId }, select: { makerHandle: true } });
    return supplier ? <ClaimNotice title="Your page is live">
      <p><Link className="font-semibold underline underline-offset-4" href={'/makers/' + supplier.makerHandle}>See {listing.name} on FreshPick</Link></p>
      <p>Finish your page so customers can choose you:</p>
      <ul className="fp-claim-checklist"><li>Add a logo or cover photo</li><li>Add products</li><li>Add prices</li></ul>
      <Link href="/dashboard" className="fp-request-button fp-request-primary">Open my dashboard</Link>
    </ClaimNotice> : <ClaimNotice title="Your page is claimed"><p>It appears once your business page is public.</p><Link href="/dashboard" className="fp-request-button fp-request-primary">Open my dashboard</Link></ClaimNotice>;
  }
  if (claimLinkExpired(listing.claimLinkExpiresAt)) return <ClaimNotice title="This link has expired"><p>Links last 30 days. Ask us for a new one.</p></ClaimNotice>;

  const submission = readSubmission(listing.ownerSubmission);
  const sent = submission?.source === 'link' ? submission.details : undefined;
  const claimPending = await prisma.businessClaim.count({ where: { prospectId: listing.id, status: 'pending', source: 'link' } }) > 0;
  const response = listing.ownerResponse === 'declined' ? 'decline' as const
    : listing.ownerResponse === 'publish' && listing.reviewStatus !== 'approved' ? 'publish' as const
      : listing.ownerResponse === 'changes' && listing.needsReview ? 'changes' as const : null;
  return <ClaimFlow
    target={{ token }}
    preview={claimPreview(listing)}
    initial={{
      name: sent?.name ?? listing.name,
      area: sent?.area ?? listing.area ?? '',
      description: sent?.description ?? listing.products ?? '',
      whatsapp: sent?.whatsapp ?? listing.whatsapp ?? '',
      options: sent?.options ?? (listing.requestOptions.length ? knownRequestOptions(listing.requestOptions) : defaultRequestOptions(listing.category)),
    }}
    answered={response}
    claimPending={claimPending}
    publicPath={listing.reviewStatus === 'approved' ? '/places/' + listing.id : null}
  />;
}
