/** Attribution required for listings imported from open map data, shown once under the cards that use it. */
export default function ListingCredits({ ids }: { ids: string[] }) {
  const osm = ids.some(id => /^osm-(node|way|relation)-\d+$/.test(id));
  const overture = ids.some(id => id.startsWith('overture-'));
  if (!osm && !overture) return null;
  return <p className="fpl-credits">
    Some listing details come from{' '}
    {osm && <><a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a> (<a href="/api/discovery/open-map">ODbL data</a>)</>}
    {osm && overture && ' and '}
    {overture && <><a href="https://docs.overturemaps.org/guides/places/">Overture Maps</a> (<a href="https://cdla.dev/permissive-2-0/">CDLA Permissive 2.0</a>)</>}.
  </p>;
}
