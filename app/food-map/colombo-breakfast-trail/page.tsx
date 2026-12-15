import { breadcrumbJsonLd, pageMetadata, serializeJsonLd } from '@/lib/seo';
import { breakfastStops, breakfastStopHref, breakfastTrailPath, breakfastTrailTitle } from '@/lib/breakfastTrail';
import { collectionJsonLd } from '@/lib/searchDiscovery';
import BreakfastTrail from '@/components/discovery/BreakfastTrail';

const description = 'Plan breakfast in Colombo 7 with three stops for hoppers, café brunch and specialty coffee. Compare dishes, addresses and menu links on the map.';
export const metadata = pageMetadata({
  path: breakfastTrailPath, title: 'Breakfast in Colombo 7 – Hoppers, Brunch & Coffee', description,
});

export default function Page() {
  const trail = collectionJsonLd(breakfastTrailPath, breakfastTrailTitle, description,
    breakfastStops.map(stop => ({ name: stop.name, path: breakfastStopHref(stop.id) })));
  const breadcrumbs = breadcrumbJsonLd([
    { name: 'FreshPick', path: '/' },
    { name: 'Food in Colombo', path: '/locations/colombo' },
    { name: breakfastTrailTitle, path: breakfastTrailPath },
  ]);
  return <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd([breadcrumbs, trail]) }} />
    <BreakfastTrail />
  </>;
}
