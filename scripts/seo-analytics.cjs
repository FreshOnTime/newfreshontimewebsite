/* eslint-disable @typescript-eslint/no-require-imports -- standalone read-only reporting utility */
const assert=require('node:assert/strict');
function date(value){assert.match(value||'',/^\d{4}-\d{2}-\d{2}$/,'Use YYYY-MM-DD dates');assert.equal(new Date(value+'T00:00:00Z').toISOString().slice(0,10),value,'Invalid date');return value;}
async function report({start,end,property,gaProperty,token,request=fetch}){
 date(start);date(end);assert(start<=end,'Start must precede end');assert(token,'SEO_GOOGLE_ACCESS_TOKEN is required');
 assert(property||gaProperty,'Configure at least one reporting property');
 if(property)assert(['sc-domain:freshpick.lk','https://www.freshpick.lk/','https://freshpick.lk/'].includes(property),'Use an authorized FreshPick Search Console property');
 if(gaProperty)assert.match(gaProperty,/^\d+$/,'GA4 property ID must be numeric');
 async function post(url,body){
  const response=await request(url,{method:'POST',redirect:'error',signal:AbortSignal.timeout(20000),headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(body)});
  if(!response.ok)throw Error('Google reporting request failed: HTTP '+response.status);
  return response.json();
 }
 const result={start,end,searchConsole:null,ga4:null};
 if(property){
  const data=await post('https://www.googleapis.com/webmasters/v3/sites/'+encodeURIComponent(property)+'/searchAnalytics/query',{startDate:start,endDate:end,dimensions:['date'],rowLimit:1000,type:'web',dataState:'final'});
  result.searchConsole={property,rows:(data.rows||[]).map(r=>({date:r.keys[0],clicks:r.clicks,impressions:r.impressions,ctr:r.ctr,position:r.position}))};
 }
 if(gaProperty){
  const data=await post('https://analyticsdata.googleapis.com/v1beta/properties/'+gaProperty+':runReport',{dateRanges:[{startDate:start,endDate:end}],dimensions:[{name:'date'}],metrics:[{name:'sessions'},{name:'engagedSessions'}],dimensionFilter:{filter:{fieldName:'sessionDefaultChannelGroup',stringFilter:{matchType:'EXACT',value:'Organic Search'}}},limit:1000});
  result.ga4={property:gaProperty,rows:(data.rows||[]).map(r=>({date:r.dimensionValues[0].value,sessions:Number(r.metricValues[0].value),engagedSessions:Number(r.metricValues[1].value)}))};
 }
 return result;
}
module.exports={report};
if(require.main===module)report({start:process.argv[2],end:process.argv[3],property:process.env.SEO_GSC_PROPERTY,gaProperty:process.env.SEO_GA4_PROPERTY,token:process.env.SEO_GOOGLE_ACCESS_TOKEN}).then(r=>console.log(JSON.stringify(r,null,2))).catch(()=>{console.error('SEO report unavailable: check date range, property permissions and a fresh read-only OAuth token.');process.exitCode=1;});
