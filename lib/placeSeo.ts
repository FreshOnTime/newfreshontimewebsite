/** Search titles, descriptions and structured data for independent listings. Only reviewed facts go in. */
import { absoluteUrl } from '@/lib/config/site';
import { publicLink } from '@/lib/discovery';
import { specificTown } from '@/lib/relatedListings';

type Place = { name: string; category: string; area: string | null; products: string | null; website: string | null };

const place = (b: Place) => b.category + ' in ' + (specificTown(b.area) ?? 'Sri Lanka');

/** People search for a business with its town, so both are in the title. */
export const placeTitle = (b: Place) => b.name + ' | ' + place(b);

export function placeDescription(b: Place) {
  const area = specificTown(b.area);
  const text = [
    `${b.name}: ${place(b)}${area ? ', Sri Lanka' : ''}.`,
    b.products?.trim().replace(/([^.!?])$/, '$1.'),
    'See contact links and similar businesses on FreshPick.',
  ].filter(Boolean).join(' ');
  return text.length <= 155 ? text : text.slice(0, 152).replace(/\s+\S*$/, '') + '...';
}

/** `Organization` rather than `LocalBusiness`, which needs a street address FreshPick does not hold. */
export function placeJsonLd(b: Place, path: string, links: readonly string[]) {
  const website = publicLink(b.website), profiles = links.filter(link => link !== website), town = specificTown(b.area);
  return {
    '@context': 'https://schema.org', '@type': 'WebPage', name: b.name, url: absoluteUrl(path), inLanguage: 'en-LK', isPartOf: { '@id': absoluteUrl('/#website') },
    about: {
      '@type': 'Organization', name: b.name, ...(website ? { url: website } : {}), ...(profiles.length ? { sameAs: profiles } : {}),
      ...(town ? { address: { '@type': 'PostalAddress', addressLocality: town, addressCountry: 'LK' } } : {}),
      description: b.products || b.category,
    },
  };
}
