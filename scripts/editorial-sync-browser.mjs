import assert from 'node:assert/strict';
import {PrismaClient} from '@prisma/client';
import {chromium} from 'playwright';
const base=new URL(process.env.VISUAL_BASE_URL||'http://127.0.0.1:3000');
const database=new URL(process.env.DATABASE_URL||'postgresql://invalid');
assert(['localhost','127.0.0.1'].includes(base.hostname),'Only isolated browser fixtures are supported');
assert(['localhost','127.0.0.1'].includes(database.hostname)&&database.pathname==='/freshpick_visual','Only isolated visual database is supported');
const db=new PrismaClient(),browser=await chromium.launch();
try{
 const page=await browser.newPage({viewport:{width:390,height:844}});
 for(const [kind,path] of [['guide','/guides'],['tradition','/traditions'],['dish','/food-atlas']]){
  const expected=await db.discoveryContent.findMany({where:{kind,published:true,publishedAt:{not:null}},select:{slug:true}});
  const wanted=new Set(expected.map(x=>x.slug)),seen=new Set();
  assert(wanted.size>0,'Missing fixtures for '+kind);
  let pages=1;
  for(let n=1;n<=pages;n++){
   const response=await page.goto(new URL(path+(n>1?'?page='+n:''),base).href,{waitUntil:'domcontentloaded'});
   assert.equal(response?.status(),200,path);
   const summary=page.locator('[data-editorial-total]').first();await summary.waitFor();
   assert.equal(Number(await summary.getAttribute('data-editorial-total')),wanted.size,'Published count differs: '+path);
   assert.equal(Number(await summary.getAttribute('data-editorial-page')),n);
   pages=Number(await summary.getAttribute('data-editorial-pages'));assert(pages>=1&&pages<=10000);
   const cards=await page.locator('main [data-editorial-entry]').evaluateAll(els=>els.map(e=>({slug:e.getAttribute('data-editorial-entry'),href:e.getAttribute('href')})));
   for(const card of cards){assert(wanted.has(card.slug),'Unexpected or unpublished entry: '+card.slug);assert(!seen.has(card.slug),'Duplicate entry: '+card.slug);assert.equal(card.href,path+'/'+card.slug);seen.add(card.slug);}
   if(n<pages){const next=page.getByRole('link',{name:'Next page',exact:true}).first();assert(await next.isVisible());assert.equal(new URL(await next.getAttribute('href'),base).searchParams.get('page'),String(n+1));}
  }
  assert.deepEqual([...seen].sort(),[...wanted].sort(),'Published records missing from '+path);
  console.log(path+': '+seen.size+' published records reconciled across '+pages+' pages');
 }
 await page.goto(new URL('/traditions?q=hoppers',base).href);
 assert(await page.locator('main [data-editorial-entry="hoppers-and-string-hoppers"]').isVisible(),'Hoppers tradition must be discoverable');
 await page.goto(new URL('/guides?q=hoppers',base).href);
 assert(await page.locator('main [data-editorial-entry="hoppers-vs-string-hoppers"]').isVisible(),'Hoppers comparison must be discoverable');
 await page.goto(new URL('/guides/hoppers-vs-string-hoppers',base).href);
 await page.getByRole('button',{name:'Create share image',exact:true}).click();
 const png=page.getByRole('link',{name:'Download PNG',exact:true});await png.waitFor();
 const bytes=await page.evaluate(async()=>{const a=document.querySelector('a[download="freshpick-discovery.png"]');const r=await fetch(a.href);return {type:r.headers.get('content-type'),size:(await r.blob()).size};});
 assert.equal(bytes.type,'image/png');assert(bytes.size>1000,'Empty share image');
 const download=page.waitForEvent('download');await png.click();assert.equal((await download).suggestedFilename(),'freshpick-discovery.png');
 await page.goto(new URL('/stories',base).href);
 for(const file of ['food-price-comparison.csv','hamper-buying-checklist.csv','food-business-setup-checklist.txt']){
  const href='/resources/'+file;assert(await page.locator('a[download][href="'+href+'"]').isVisible());
  const response=await page.request.get(new URL(href,base).href);assert.equal(response.status(),200);assert((await response.body()).length>50);
 }
 await page.goto(new URL('/ask-freshpick',base).href);
 await page.locator('input[name=q]').fill('hoppers');
 await page.locator('select[name=scope]').selectOption('guides');
 await page.getByRole('button',{name:'Find food',exact:true}).click();
 await page.waitForURL(url=>url.pathname==='/guides'&&url.searchParams.get('q')==='hoppers');
 assert(await page.locator('main [data-editorial-entry="hoppers-vs-string-hoppers"]').isVisible());
 await page.goto(new URL('/makers',base).href);
 const search=page.locator('main form[role=search]');await search.locator('input[name=q]').fill('Visual review fixture');
 await search.getByRole('button',{name:'Search',exact:true}).click();
 await page.waitForURL(url=>url.pathname==='/makers'&&url.searchParams.get('q')==='Visual review fixture');
 await page.locator('#discovery-results[data-query="Visual review fixture"]').waitFor();
 assert(await page.getByRole('heading',{name:'Visual review fixture — bakery',exact:true}).isVisible(),'Search must return matching fixture business');
}finally{await browser.close();await db.$disconnect();}
