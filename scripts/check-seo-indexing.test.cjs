/* eslint-disable @typescript-eslint/no-require-imports */
const {test}=require('node:test'),assert=require('node:assert/strict');
const {checkSeo,sitemapUrls,inspectHtml}=require('./check-seo-indexing.cjs');
test('parses unique sitemap URLs',()=>assert.deepEqual(sitemapUrls('<urlset><url><loc>https://example.com/a</loc></url><url><loc>https://example.com/a</loc></url></urlset>'),['https://example.com/a']));
test('detects noindex, wrong canonical and error HTML',()=>assert.deepEqual(inspectHtml('<link href="https://example.com/other" rel="canonical"><meta name="robots" content="noindex"><h1>Something slipped.</h1>',new Headers(),'https://example.com/a'),['noindex','canonical mismatch','error page returned HTML']));
test('reports redirects and 5xx without following them',async()=>{const r=await checkSeo('https://example.com',async(url,opts)=>{assert.equal(opts.redirect,'manual');return url.endsWith('/sitemap.xml')?new Response('<loc>https://example.com/a</loc><loc>https://example.com/b</loc>'):new Response('',{status:url.endsWith('/a')?308:503});});assert.deepEqual(r.failures.map(x=>x.status),[308,503]);});
