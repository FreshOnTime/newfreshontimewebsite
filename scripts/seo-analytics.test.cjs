/* eslint-disable @typescript-eslint/no-require-imports */
const {test}=require('node:test'),assert=require('node:assert/strict');
const {report}=require('./seo-analytics.cjs');
const config={start:'2026-11-01',end:'2026-11-28',property:'sc-domain:freshpick.lk',gaProperty:'123456',token:'fixture-only'};
test('read-only aggregate reporting uses fixed Google endpoints and organic session filter',async()=>{
 const requests=[];
 const result=await report({...config,request:async(url,opts)=>{
  requests.push({url,opts});assert.equal(opts.redirect,'error');assert.equal(opts.headers.Authorization,'Bearer fixture-only');
  if(url.includes('webmasters'))return new Response(JSON.stringify({rows:[{keys:['2026-11-01'],clicks:7,impressions:70,ctr:.1,position:4}]}));
  assert.equal(JSON.parse(opts.body).dimensionFilter.filter.stringFilter.value,'Organic Search');
  return new Response(JSON.stringify({rows:[{dimensionValues:[{value:'20261101'}],metricValues:[{value:'9'},{value:'5'}]}]}));
 }});
 assert.equal(requests.length,2);assert.equal(result.searchConsole.rows[0].clicks,7);assert.equal(result.ga4.rows[0].sessions,9);
 assert(!JSON.stringify(result).includes('fixture-only'));
});
test('rejects unexpected properties, malformed dates and missing token before network',async()=>{
 for(const change of [{property:'sc-domain:example.com'},{gaProperty:'1/other'},{start:'2026-02-30'},{token:''}]){
  await assert.rejects(report({...config,...change,request:()=>assert.fail('unexpected network')}));
 }
});
test('reports API failure instead of fabricated zeroes',async()=>assert.rejects(report({...config,request:async()=>new Response('',{status:403})}),/403/));
test('empty valid results are distinguished from unconfigured providers',async()=>{
 const result=await report({...config,gaProperty:undefined,request:async()=>new Response('{}')});
 assert.deepEqual(result.searchConsole.rows,[]);assert.equal(result.ga4,null);
});
