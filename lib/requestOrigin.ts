/** Prefer a supplied Origin over Referer. An explicit foreign or opaque origin is never rescued by a Referer. */
export function requestOriginAllowed(origin:string|null,referer:string|null,host:string|null,frontendUrl?:string){
 const allowed=new Set<string>();
 for(const value of [host?'https://'+host:undefined,host?'http://'+host:undefined,frontendUrl]){
  if(!value)continue;
  try{const url=new URL(value);if(['http:','https:'].includes(url.protocol)&&!url.username&&!url.password)allowed.add(url.origin);}catch{/* Ignore invalid deployment values. */}
 }
 if(origin!==null)return allowed.has(origin);
 if(!referer)return false;
 try{const url=new URL(referer);return !url.username&&!url.password&&allowed.has(url.origin);}catch{return false;}
}
