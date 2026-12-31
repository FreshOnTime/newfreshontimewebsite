import {DepartmentMenu} from '@/components/discovery/DepartmentMenu';
import {EditorialHeader} from '@/components/discovery/Editorial';
import Link from 'next/link';
import TownLinks from '@/components/discovery/TownLinks';
import {townLinks} from '@/lib/townPages';
import {collectionJsonLd,departmentLinks} from '@/lib/searchDiscovery';
import {pageMetadata,serializeJsonLd} from '@/lib/seo';
export const metadata=pageMetadata({path:'/explore',title:'Explore Food Categories in Sri Lanka',description:'Discover independent makers, food brands, products, restaurants and local experiences in Sri Lanka.'});
export const dynamic='force-dynamic';
export default async function Explore(){const towns=await townLinks();return <div className="fp26-shell"><script type="application/ld+json" dangerouslySetInnerHTML={{__html:serializeJsonLd(collectionJsonLd("/explore","Explore local food businesses in Sri Lanka","Discover Sri Lankan food departments.",departmentLinks))}}/><EditorialHeader eyebrow="Discover Sri Lanka" title="Discover your local favourites." description="Choose a department, find businesses and offerings, and learn more about the people behind them."/><DepartmentMenu title="Browse categories" showAllLink={false}/><section className="fp26-guide-section"><h2>Explore by location</h2><div className="fp26-directory-tools"><Link href="/locations/colombo">Food, cafés and restaurants in Colombo</Link></div></section><TownLinks id="explore-towns" title="Browse by town" towns={towns} named/></div>}
