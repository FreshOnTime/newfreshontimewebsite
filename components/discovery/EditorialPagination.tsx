import Link from 'next/link';
import {editorialHref} from '@/lib/editorialListing';
export default function EditorialPagination({path,filters,page,pages,total,start,end,label,publishedTotal,position='Top'}:{path:string;filters:Record<string,string>;page:number;pages:number;total:number;start:number;end:number;label:string;publishedTotal:number;position?:'Top'|'Bottom'}){
 return <div className="my-5 flex flex-wrap items-center justify-between gap-3" data-editorial-total={publishedTotal} data-editorial-matched={total} data-editorial-page={page} data-editorial-pages={pages}>
 <p className="fp26-meta" role="status">{total?<>Showing {start}–{end} of {total} {label}</>:<>No matching {label}</>}{total!==publishedTotal&&<> · {publishedTotal} published in total</>}</p>
 {pages>1&&<nav aria-label={position+' '+label+' pages'} className="flex flex-wrap items-center gap-3 text-sm">{page>1&&<Link href={editorialHref(path,filters,page-1)} className="inline-flex min-h-11 items-center underline">Previous</Link>}<span aria-current="page">Page {page} of {pages}</span>{page<pages&&<Link href={editorialHref(path,filters,page+1)} className="fp26-action">Next page</Link>}</nav>}
 </div>;
}
