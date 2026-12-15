/* eslint-disable @typescript-eslint/no-require-imports -- read-only sitemap audit */
const {target}=require('./check-discovery-http.cjs');
const decode=s=>s.replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&apos;/g,"'");
function sitemapUrls(xml){return [...new Set([...xml.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/gi)].map(m=>decode(m[1].trim())))];}
function attrs(tag){return Object.fromEntries([...tag.matchAll(/([\w-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g)].map(m=>[m[1].toLowerCase(),decode(m[2]??m[3]??m[4])]));}
function inspectHtml(html,headers,expected){
 // Ignore metadata-shaped strings in hydration scripts, comments and templates.
 const markup=html.replace(/<!--[\s\S]*?-->/g,'');
 const scripts=[...markup.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)];
 const visible=markup.replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi,'').replace(/<template\b[^>]*>[\s\S]*?<\/template\s*>/gi,'');
 const tags=[...visible.matchAll(/<(?:link|meta)\b[^>]*>/gi)].map(m=>attrs(m[0]));
 const canonicals=tags.filter(t=>t.rel?.toLowerCase().split(/\s+/).includes('canonical'));
 const noindex=tags.some(t=>['robots','googlebot'].includes(t.name?.toLowerCase())&&/\bnoindex\b/i.test(t.content||''))||/\bnoindex\b/i.test(headers.get('x-robots-tag')||'');
 const issues=[];
 if(noindex)issues.push('noindex');
 if(!canonicals.length||!canonicals[0].href?.trim())issues.push('missing canonical');
 else {try{if(new URL(canonicals[0].href,expected).href!==expected)issues.push('canonical mismatch');}catch{issues.push('invalid canonical');}}
 if(canonicals.length>1)issues.push('multiple canonicals');
 if(!/<h1(?:\s|>)/i.test(visible))issues.push('missing H1');
 if(/<h1[^>]*>\s*(?:Something slipped\.|A little off the food trail\.)/i.test(visible))issues.push('error page returned HTML');
 const titles=[...visible.matchAll(/<title\b[^>]*>([\s\S]*?)<\/title\s*>/gi)];
 if(!titles.some(m=>decode(m[1]).trim()))issues.push('missing title');
 if(titles.length>1)issues.push('multiple titles');
 const descriptions=tags.filter(t=>t.name?.toLowerCase()==='description');
 if(!descriptions.some(t=>t.content?.trim()))issues.push('missing description');
 if(descriptions.length>1)issues.push('multiple descriptions');
 for(const m of scripts){
  if(attrs(m[1]).type?.toLowerCase()!=='application/ld+json')continue;
  try{const data=JSON.parse(m[2]);if(!data||typeof data!=='object')throw Error('not an object');}
  catch{issues.push('invalid JSON-LD');break;}
 }
 return issues;
}
async function checkSeo(origin,request=fetch,max=200){
 origin=target(origin);const results=[];
 const get=path=>request(origin+path,{redirect:'manual',signal:AbortSignal.timeout(12000),headers:{'User-Agent':'FreshPickSeoReleaseCheck/1.0'}});
 const sitemap=await get('/sitemap.xml');if(!sitemap.ok)throw Error('Sitemap HTTP '+sitemap.status);
 const urls=sitemapUrls(await sitemap.text());if(!urls.length)throw Error('Empty sitemap');
 const local=new URL(origin).hostname==='localhost'||new URL(origin).hostname==='127.0.0.1'||new URL(origin).hostname==='[::1]';
 for(const url of urls.slice(0,max)){
  let path=url;
  try{const u=new URL(url);if(u.username||u.password||u.search||u.hash||(!local&&u.origin!==origin)||(local&&u.origin!==origin&&u.origin!=='https://www.freshpick.lk')){results.push({url,status:null,issues:['noncanonical sitemap URL']});continue;}
   path=u.pathname;const r=await get(path);const issues=r.status!==200?['HTTP '+r.status]:inspectHtml(await r.text(),r.headers,url);results.push({url,status:r.status,issues});
  }catch{results.push({url,status:null,issues:['request failed']});}
 }
 return {total:urls.length,checked:results.length,remaining:Math.max(0,urls.length-results.length),failures:results.filter(r=>r.issues.length),results};
}
module.exports={checkSeo,sitemapUrls,inspectHtml};
if(require.main===module){const max=Number(process.argv[3]||200);if(!process.argv[2]||!Number.isInteger(max)||max<1||max>1000){console.error('Usage: npm run check:seo -- https://www.freshpick.lk [max 1–1000]');process.exitCode=1;}else checkSeo(process.argv[2],fetch,max).then(report=>{console.log(JSON.stringify(report,null,2));if(report.failures.length||report.remaining)process.exitCode=1;}).catch(e=>{console.error(e.message);process.exitCode=1;});}
