/* eslint-disable @typescript-eslint/no-require-imports */
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {checkDiscoveryHttp,target,PUBLIC_PATHS}=require('./check-discovery-http.cjs');
function fixture(url,options){
 assert.equal(options.redirect,'manual');
 assert.equal(options.method,undefined);
 const path=new URL(url).pathname;
 if(path.endsWith('/freshpick-release-missing'))return new Response('Not found',{status:404});
 if(path==='/food-map')return new Response(null,{status:308,headers:{location:'/discover'}});
 if(path.startsWith('/resources/'))return new Response('A downloadable fixture worksheet with sufficient content to validate the probe.',{headers:{'content-type':'text/plain'}});
 if(path==='/collections')return new Response(null,{status:308,headers:{location:'/explore'}});
 if(path.startsWith('/api/'))return new Response('{}',{status:401});
 if(path==='/robots.txt')return new Response('Sitemap: https://example.com/sitemap.xml');
 if(path==='/sitemap.xml')return new Response('<urlset></urlset>');
 return new Response('<html><title>FreshPick</title><h1>FreshPick</h1></html>',{headers:{'content-type':'text/html'}});
}
test('rejects credentials, paths and cleartext remote hosts',()=>{
 assert.throws(()=>target('https://user:password@example.com'));
 assert.throws(()=>target('https://example.com/path'));
 assert.throws(()=>target('http://example.com'));
 assert.equal(target('http://127.0.0.1:3000'),'http://127.0.0.1:3000');
});
test('passes expected public HTML, crawler files and protected APIs',async()=>{
 const result=await checkDiscoveryHttp('https://example.com',fixture);
 assert.equal(result.ready,true);assert.equal(result.results.length,PUBLIC_PATHS.length+14);
});
test('fails anonymous admin exposure and unavailable sitemap',async()=>{
 const result=await checkDiscoveryHttp('https://example.com',(url,options)=>url.endsWith('/api/admin/growth')?new Response('{}'):url.endsWith('/sitemap.xml')?new Response('unavailable',{status:503}):fixture(url,options));
 assert.equal(result.ready,false);assert.deepEqual(result.results.filter(r=>!r.ok).map(r=>r.path),['/sitemap.xml','/api/admin/growth']);
});

test('fails soft 404 and masked share-link routes',async()=>{const result=await checkDiscoveryHttp('https://example.com',(url,opts)=>url.includes('/collections/freshpick-release-missing')?new Response('<h1>Page not found</h1>'):fixture(url,opts));assert.equal(result.ready,false);assert.deepEqual(result.results.filter(r=>!r.ok).map(r=>r.path),['/collections/freshpick-release-missing']);});

test('rejects successful-looking error pages and HTML returned as resources',async()=>{const result=await checkDiscoveryHttp('https://example.com',(url,opts)=>url.endsWith('/join')?new Response('<h1>Page not found</h1>',{headers:{'content-type':'text/html'}}):url.endsWith('/resources/food-price-comparison.csv')?new Response('<h1>FreshPick</h1>',{headers:{'content-type':'text/html'}}):fixture(url,opts));assert.equal(result.ready,false);assert.deepEqual(result.results.filter(r=>!r.ok).map(r=>r.path),['/join','/resources/food-price-comparison.csv']);});
