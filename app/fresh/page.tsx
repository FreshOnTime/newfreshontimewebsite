import {FreshProductShelf} from '@/components/discovery/FreshShelves';
import {parseFreshPage} from '@/lib/freshPagination';
import {pageMetadata} from '@/lib/seo';
export const dynamic='force-dynamic';
export const metadata=pageMetadata({path:'/fresh',title:'New Food Products in Sri Lanka',description:'Explore food products added to FreshPick in the past seven days. Contact independent food businesses directly.'});
export default async function FreshPage({searchParams}:{searchParams:Promise<{page?:string|string[]}>}){const page=parseFreshPage((await searchParams).page);return <div className="fp26-shell py-10"><h1 className="font-serif text-4xl text-brand-green">Fresh this week</h1><FreshProductShelf title="Recently added products" full page={page}/></div>;}
