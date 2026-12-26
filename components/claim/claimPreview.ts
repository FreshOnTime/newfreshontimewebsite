import type { DiscoveryProspect } from '@prisma/client';
import { publicLink } from '@/lib/discovery';
import type { ClaimPreview } from './ClaimFlow';

export function claimPreview(listing: Pick<DiscoveryProspect, 'id' | 'name' | 'category' | 'area' | 'products' | 'website' | 'instagram' | 'facebook' | 'tiktok'>): ClaimPreview {
  const links = [
    ['Website', publicLink(listing.website)], ['Instagram', publicLink(listing.instagram, 'instagram.com')],
    ['Facebook', publicLink(listing.facebook, 'facebook.com')], ['TikTok', publicLink(listing.tiktok, 'tiktok.com')],
  ] as const;
  return {
    id: listing.id, name: listing.name, category: listing.category, area: listing.area ?? '', description: listing.products ?? '',
    links: links.flatMap(([label, href]) => href ? [{ label, href }] : []),
  };
}
