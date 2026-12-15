import { editorialIndex } from '@/lib/editorialIndex';
import { absoluteUrl } from '@/lib/config/site';
import { serializeJsonLd } from '@/lib/seo';

const config = { title: 'Guides', description: 'Food guides', seoTitle: 'Food guides', seoDescription: 'Read guides' };
const rows = Array.from({length: 26}, (_, i) => ({name: 'Guide ' + i, path: '/guides/' + i}));
const result = (query: Parameters<typeof editorialIndex>[2]) =>
  editorialIndex('/guides', config, query, rows, row => row);

it('keeps the canonical URL and structured list aligned with the visible slice', () => {
  const first = result({});
  expect(first.schema?.mainEntity?.itemListElement).toHaveLength(24);
  const { metadata, schema, paging } = result({ page: '2' });
  expect(schema?.url).toBe(absoluteUrl('/guides?page=2'));
  expect(metadata.alternates?.canonical).toBe(schema?.url);
  expect(schema?.mainEntity?.itemListElement.map(i => i.url)).toEqual(paging.entries.map(i => absoluteUrl(i.path)));
  expect(paging.entries).toEqual(rows.slice(24));
});
it('rejects non-existent public pages and keeps filters usable without indexing them', () => {
  expect(() => result({ page: '9999' })).toThrow(/404/);
  const filtered = result({ page: '9999', q: 'rice' });
  expect(filtered.metadata.robots).toMatchObject({index: false, follow: true});
  expect(filtered.schema).toBeNull();
  expect(filtered.paging.page).toBe(2);
  expect(result({ page: '1' }).schema?.url).toBe(absoluteUrl('/guides'));
});
it('escapes CMS text before embedding a collection', () => {
  const item = {name: '</script> & food', path: '/guides/food'};
  const schema = editorialIndex('/guides', config, {}, [item], row => row).schema;
  expect(serializeJsonLd(schema)).not.toContain('</script>');
});
