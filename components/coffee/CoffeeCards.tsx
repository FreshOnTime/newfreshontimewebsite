import { BusinessCard } from '@/components/discovery/BusinessCard';
import { ProspectCard } from '@/components/discovery/Directory';
import type { CoffeeListing } from '@/lib/coffeeShops';

export default function CoffeeCards({ shops }: { shops: CoffeeListing[] }) {
  const pages = shops.flatMap(shop => shop.page ? [shop] : []);
  const listings = shops.flatMap(shop => shop.listing ? [shop] : []);
  const labels = (shop: CoffeeListing) => [shop.orders && 'Takes orders', shop.bookings && 'Takes bookings'].filter(Boolean) as string[];
  return <>
    {pages.length > 0 && <div className="fp-listings">{pages.map(shop => <BusinessCard key={shop.page.id} business={shop.page} labels={labels(shop)} />)}</div>}
    {listings.length > 0 && <div className="fp26-resultgrid">{listings.map(shop => <ProspectCard key={shop.listing.id} business={shop.listing} labels={labels(shop)} />)}</div>}
  </>;
}
