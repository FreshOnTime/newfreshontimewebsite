import ListingGrid from '@/components/listings/ListingGrid';
import type { CoffeeListing } from '@/lib/coffeeShops';

export default function CoffeeCards({ shops, rail, label = 'Coffee shops' }: { shops: CoffeeListing[]; rail?: boolean; label?: string }) {
  return <ListingGrid listings={shops.map(shop => shop.view)} rail={rail} label={label} />;
}
