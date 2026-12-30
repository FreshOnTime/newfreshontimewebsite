import { absoluteUrl } from '@/lib/config/site';

type Founder = { id: string; name: string; title: string; /** A square photo in public/, ideally 800px or more. */ photo?: string };

/** The people behind FreshPick. The About page, footer and structured data all read this list. */
export const founders: readonly Founder[] = [
  { id: 'savi-saluwadana', name: 'Savi Saluwadana', title: 'Co-founder and CTO', photo: '/images/team/savi-saluwadana.webp' },
  { id: 'bhanuka-dassanayake', name: 'Bhanuka Dassanayake', title: 'Co-founder and CEO', photo: '/images/team/bhanuka-dassanayake.webp' },
  { id: 'ravija-anthony-vitharana', name: 'Ravija Anthony Vitharana', title: 'Co-founder and CSO', photo: '/images/team/ravija-anthony-vitharana.webp' },
];

/** "A, B and C" */
export const founderNames = founders.map(f => f.name).join(', ').replace(/, ([^,]*)$/, ' and $1');

const personId = (id: string) => absoluteUrl('/about') + '#' + id;
/** Points the organisation at its founders, who are described once here. */
export const foundersJsonLd = founders.map(f => ({
  '@type': 'Person', '@id': personId(f.id), name: f.name, jobTitle: f.title,
  url: personId(f.id), ...(f.photo ? { image: absoluteUrl(f.photo) } : {}), worksFor: { '@id': absoluteUrl('/#organization') },
}));
export const aboutJsonLd = {
  '@context': 'https://schema.org', '@type': 'AboutPage', '@id': absoluteUrl('/about') + '#page', url: absoluteUrl('/about'),
  name: 'About FreshPick', about: { '@id': absoluteUrl('/#organization') },
  mentions: founders.map(f => ({ '@id': personId(f.id) })),
};
