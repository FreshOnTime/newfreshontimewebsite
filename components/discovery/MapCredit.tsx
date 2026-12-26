export default function MapCredit({id}:{id:string}) {
  if (/^osm-(node|way|relation)-\d+$/.test(id)) return <p className="fp26-meta">
    <a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a> · <a href="/api/discovery/open-map">ODbL data</a>
  </p>;
  if (id.startsWith('overture-')) return <p className="fp26-meta"><a href="https://docs.overturemaps.org/guides/places/">Overture Maps</a> · <a href="https://cdla.dev/permissive-2-0/">CDLA Permissive 2.0</a></p>;
  return null;
}
