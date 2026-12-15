import {DepartmentMenu} from '@/components/discovery/DepartmentMenu';
import {EditorialHeader} from '@/components/discovery/Editorial';
import Link from 'next/link';
import {collectionJsonLd,departmentLinks} from '@/lib/searchDiscovery';
import {pageMetadata,serializeJsonLd} from '@/lib/seo';
export const metadata=pageMetadata({path:'/explore',title:'Explore Lifestyle Categories in Sri Lanka',description:'Discover independent makers, lifestyle brands, products, restaurants and local experiences in Sri Lanka.'});
export default function Explore(){return <div className="fp26-shell"><script type="application/ld+json" dangerouslySetInnerHTML={{__html:serializeJsonLd(collectionJsonLd("/explore","Explore local lifestyle businesses in Sri Lanka","Discover Sri Lankan lifestyle departments.",departmentLinks))}}/><EditorialHeader eyebrow="Discover Sri Lanka" title="Discover your local favourites." description="Choose a department, find businesses and offerings, and learn more about the people behind them."/><DepartmentMenu title="Browse categories" showAllLink={false}/><section className="fp26-guide-section"><h2>Explore by location</h2><div className="fp26-directory-tools"><Link href="/locations/colombo">Food, cafés and restaurants in Colombo</Link></div></section></div>}
