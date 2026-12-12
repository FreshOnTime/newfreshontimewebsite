/* eslint-disable @typescript-eslint/no-require-imports -- standalone read-only HTTP probe */
const PUBLIC_PATHS=['/','/food-products','/makers','/food-feed','/discover','/eat-drink','/ask-freshpick','/for-businesses','/contact','/fresh','/drops','/live','/trade','/stories','/join','/guides','/traditions','/food-atlas','/seasonal','/seasonal/christmas-hampers','/seasonal/christmas-cakes','/seasonal/corporate-food-gifts','/seasonal/festive-catering','/locations/colombo'];
function target(value){
 const url=new URL(value);
 if(url.username||url.password||url.search||url.hash||url.pathname!=='/'||!['https:','http:'].includes(url.protocol))throw Error('Supply a site origin without credentials, paths or query strings.');
 if(url.protocol==='http:'&&!['localhost','127.0.0.1','[::1]'].includes(url.hostname))throw Error('HTTPS is required for non-local targets.');
 return url.origin;
}
async function checkDiscoveryHttp(value,request=fetch){
 const origin=target(value);
 const results=[];
 async function probe(path,validate){
  try{
   const response=await request(origin+path,{redirect:'manual',signal:AbortSignal.timeout(12000),headers:{'User-Agent':'FreshPickReleaseCheck/1.0'}});
   const ok=await validate(response);
   results.push({path,status:response.status,ok});
  }catch{results.push({path,status:null,ok:false});}
 }
 const html=async r=>{
  if(!r.ok||!/text\/html/i.test(r.headers.get('content-type')||''))return false;
  const body=await r.text();
  return /<h1[\s>]/i.test(body)&&!/<h1[^>]*>\s*(?:404|Page not found|Internal server error|Application error)\s*<\/h1>/i.test(body);
 };
 const resources=['/resources/food-price-comparison.csv','/resources/hamper-buying-checklist.csv','/resources/food-business-setup-checklist.txt'];
 // Sequential probes intentionally avoid load spikes on the public deployment.
 for(const path of PUBLIC_PATHS)await probe(path,html);
 await probe('/robots.txt',async r=>r.ok&&/sitemap:\s*https?:\/\/[^\s]+\/sitemap\.xml/i.test(await r.text()));
 await probe('/sitemap.xml',async r=>r.ok&&/<(?:urlset|sitemapindex)\b/i.test(await r.text()));
 // Missing dynamic pages should return a real 404, not a streamed 200 or generic redirect.
 for(const path of ['/seasonal/freshpick-release-missing','/collections/freshpick-release-missing','/makers/freshpick-release-missing'])await probe(path,async r=>r.status===404);
 for(const path of resources)await probe(path,async r=>r.ok&&!/text\/html/i.test(r.headers.get('content-type')||'')&&(await r.text()).trim().length>50);
 await probe('/food-map',async r=>[301,308].includes(r.status)&&new URL(r.headers.get('location')||'/',origin).pathname==='/discover');
 await probe('/api/suppliers/onboarding-draft',async r=>[401,403].includes(r.status));
 await probe('/collections',async r=>[301,308].includes(r.status)&&new URL(r.headers.get('location')||'/',origin).pathname==='/explore');
 await probe('/api/admin/growth',async r=>[401,403].includes(r.status));
 await probe('/api/growth/customer',async r=>[401,403].includes(r.status));
 await probe('/api/growth/business',async r=>[401,403].includes(r.status));
 return {origin,results,ready:results.every(r=>r.ok)};
}
module.exports={checkDiscoveryHttp,target,PUBLIC_PATHS};
if(require.main===module){
 if(!process.argv[2]){console.error('Usage: npm run check:http -- https://www.freshpick.lk');process.exitCode=1;}
 else checkDiscoveryHttp(process.argv[2]).then(report=>{console.log(JSON.stringify(report,null,2));if(!report.ready)process.exitCode=1;}).catch(()=>{console.error('Invalid target or probe failure.');process.exitCode=1;});
}
