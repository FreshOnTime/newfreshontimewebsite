import {pageMetadata} from '@/lib/seo';
import {breakfastTrailPath,breakfastTrailTitle} from '@/lib/breakfastTrail';
import BreakfastTrail from '@/components/discovery/BreakfastTrail';
export const metadata=pageMetadata({path:breakfastTrailPath,title:breakfastTrailTitle,description:'Three editorial breakfast stops in Colombo 7. Explore the map, save places and mark your own tasting progress.'});
export default function Page(){return <BreakfastTrail/>;}
