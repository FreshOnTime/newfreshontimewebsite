export function editorialQuery(value:unknown,max=100){return typeof value==='string'?value.trim().slice(0,max):'';}
export function editorialCategories(entries:readonly {category:string}[]){return [...new Set(entries.map(e=>e.category.trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'en'));}
export function editorialPage<T>(entries:readonly T[],raw:unknown,pageSize=24){
 const requested=typeof raw==='string'&&/^\d{1,4}$/.test(raw)?Math.max(1,Number(raw)):1;
 const pages=Math.max(1,Math.ceil(entries.length/pageSize)),page=Math.min(requested,pages),start=(page-1)*pageSize;
 return {page,pages,total:entries.length,start:entries.length?start+1:0,end:Math.min(start+pageSize,entries.length),entries:entries.slice(start,start+pageSize)};
}
export function editorialHref(path:string,filters:Record<string,string>,page=1){
 const p=new URLSearchParams();for(const [k,v] of Object.entries(filters))if(v)p.set(k,v);
 if(page>1)p.set('page',String(page));return path+(p.size?'?'+p.toString():'');
}
export function matchTraditions<T extends {title:string;summary:string;category:string;aliases:readonly string[]}>(entries:readonly T[],query:string,category:string){
 const normalize=(s:string)=>s.normalize('NFC').toLowerCase();
 const words=normalize(query).split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean);
 return entries.filter(e=>(!category||e.category===category)&&words.every(w=>normalize([e.title,e.summary,e.category,...e.aliases].join(' ')).includes(w)));
}
