import {areaOptions} from '@/lib/areaOptions';
export default function AreaSuggestions({id}:{id:string}){return <datalist id={id}>{areaOptions.map(area=><option key={area} value={area}/>)}</datalist>}
