import { existsSync, readFileSync } from 'node:fs';
import { aboutJsonLd, founderNames, founders, foundersJsonLd } from '@/lib/founders';

const read = (path: string) => readFileSync(path, 'utf8');

it('names all three co-founders, once each', () => {
  expect(founderNames).toBe('Savi Saluwadana, Bhanuka Dassanayake and Ravija Anthony Vitharana');
  expect(new Set(founders.map(f => f.id)).size).toBe(3);
  expect(founders.map(f => f.title)).toEqual(['Co-founder and CTO', 'Co-founder and CEO', 'Co-founder and CSO']);
});
it('links every founder in the structured data to a place on the About page', () => {
  for (const [i, person] of foundersJsonLd.entries()) {
    expect(person).toMatchObject({ '@type': 'Person', name: founders[i].name, jobTitle: founders[i].title });
    expect(person.url).toMatch(new RegExp('/about#' + founders[i].id + '$'));
    expect(person.worksFor['@id']).toMatch(/\/#organization$/);
  }
  expect(aboutJsonLd.mentions).toHaveLength(3);
  for (const f of founders) if (f.photo) expect(existsSync('public' + f.photo)).toBe(true);
});
it('shows them on the About page, in the footer and in the site details', () => {
  expect(read('app/about/page.tsx')).toContain('founders.map');
  expect(read('components/layout/Footer.tsx')).toContain('{founderNames}');
  expect(read('app/layout.tsx')).toContain('"founder": foundersJsonLd');
});
