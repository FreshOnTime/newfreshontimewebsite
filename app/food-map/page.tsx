import {permanentRedirect} from 'next/navigation';
import {nationwideArea} from '@/lib/foodDepartments';
export const dynamic='force-dynamic';
// Retire the incomplete general map without breaking existing bookmarks.
// The distinct editorial breakfast trail remains available at its own URL.
export default async function Page({searchParams}:{searchParams:Promise<{area?:string}>}){
 const area=nationwideArea((await searchParams).area);
 permanentRedirect('/discover'+(area?'?area='+encodeURIComponent(area):''));
}
