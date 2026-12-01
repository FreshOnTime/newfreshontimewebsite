import {WeekendDropShelf} from '@/components/discovery/FreshShelves';
import {pageMetadata} from '@/lib/seo';
export const dynamic='force-dynamic';
export const metadata=pageMetadata({path:'/drops',title:'Upcoming Food Drops & Preorders in Sri Lanka',description:'Discover upcoming small-batch food offerings and contact independent food makers directly about availability.'});
export default function DropsPage(){return <main className="fp26-shell py-10"><h1 className="font-serif text-4xl text-brand-green">FreshPick drops</h1><WeekendDropShelf title="Upcoming batches" full/></main>;}
