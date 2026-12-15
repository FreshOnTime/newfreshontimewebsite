import assert from 'node:assert/strict';
import {PrismaClient} from '@prisma/client';
import bcrypt from 'bcryptjs';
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

 await page.getByRole('link',{name:'View business portfolio',exact:true}).first().click();
 await page.waitForURL(url=>url.pathname==='/makers/visual-review-bakery');
 assert(await page.getByRole('navigation',{name:'Business portfolio sections'}).isVisible());
 assert(await page.getByRole('heading',{name:'About Visual review fixture — bakery',exact:true}).isVisible());
 assert(await page.getByText('Visual review loaf',{exact:true}).count()>0);
 assert.equal(await page.getByText('Visual review hidden cake',{exact:true}).count(),0);
 await page.goto(new URL('/food-feed?kind=Product&area=Test%20town',base).href);
 assert(await page.locator('main [data-feed-entry]').count()>0,'Expected published test products');
 assert.equal(await page.locator('main [data-feed-entry]:not([data-feed-kind="Product"])').count(),0);
 assert.equal(await page.getByText('Visual review hidden cake',{exact:true}).count(),0);
 const feedCard=page.locator('main [data-feed-entry]').first();
 assert.equal(await feedCard.evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(232, 242, 223)');
 await page.goto(new URL('/food-feed?kind=Product&area=No%20such%20fixture%20town',base).href);
 assert.equal(await page.locator('main [data-feed-entry]').count(),0);
 await page.goto(new URL('/join',base).href);
 assert(await page.getByRole('heading',{name:'Give your food business a place of its own.',exact:true}).isVisible());
 await page.getByRole('heading',{name:'Make your food easier to find.',exact:true}).waitFor({state:'visible'});
 for(const benefit of ['A public business page','Your own publishing studio','Direct customer enquiries'])assert(await page.getByRole('heading',{name:benefit,exact:true}).isVisible(),benefit+' must be visible');
 const applicant=await db.user.create({data:{firstName:'Test applicant',email:'visual-application@example.invalid',passwordHash:await bcrypt.hash('VisualFixtureOnly123!',10),role:'customer',isEmailVerified:false}});
 const session=await browser.newContext({viewport:{width:390,height:844}});
 try{
   // Chromium treats loopback as a trustworthy origin for Secure cookies.
   // APIRequestContext's HTTP cookie jar can omit them on subsequent requests.
   // Exercise browser fetch, just like the real onboarding form; never copy
   // credentials into headers or weaken production cookie flags.
   const member=await session.newPage();
   await member.goto(new URL('/auth/login',base).href,{waitUntil:'domcontentloaded'});
   const request=async(path,method='GET',data)=>member.evaluate(async({path,method,data})=>{
     const response=await fetch(path,{method,credentials:'same-origin',...(data===undefined?{}:{headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})});
     return {status:response.status,ok:response.ok,body:await response.json().catch(()=>null)};
   },{path,method,data});
   assert.equal((await request('/api/suppliers/onboarding-draft')).status,401,'Anonymous draft must remain private');
   const login=await request('/api/auth/login','POST',{identifier:applicant.email,password:'VisualFixtureOnly123!'});
   assert(login.ok,'Fixture member login failed: '+login.status);
   const cookies=await session.cookies();
   assert(cookies.some(c=>c.name==='accessToken'&&c.httpOnly&&c.secure),'Login must issue a Secure HttpOnly access cookie');
   const initial=await request('/api/suppliers/onboarding-draft');
   assert.equal(initial.status,200,'Authenticated draft read failed: '+JSON.stringify(initial.body));
   const draft={name:'Visual application fixture',type:'cafe',town:'Jaffna',phone:'0779876543',step:3,offerings:[{label:'Matcha',category:'tea-coffee'}]};
   const saved=await request('/api/suppliers/onboarding-draft','PUT',draft);
   assert.equal(saved.status,200,'Draft save: '+JSON.stringify(saved.body));
   const loaded=await request('/api/suppliers/onboarding-draft');
   assert.equal(loaded.status,200);
   assert.deepEqual(loaded.body.draft,draft);
   const submitted=await request('/api/suppliers/register','POST',{businessType:draft.type,companyName:draft.name,town:draft.town,country:'Sri Lanka',phone:draft.phone,offerings:draft.offerings,businessSpecialties:['tea-coffee']});
   // Avoid logging the supplier record or account details on success/failure.
   assert.equal(submitted.status,201,'Application submit failed with HTTP '+submitted.status);
   const linked=await db.user.findUnique({where:{id:applicant.id},include:{supplier:true}});
   assert.equal(linked.role,'supplier');assert.equal(linked.supplier.applicationStatus,'pending');assert.equal(linked.supplier.status,'inactive');assert.equal(linked.supplier.makerPublished,false);
   assert.equal(await db.emailOutbox.count({where:{recipient:applicant.email}}),0,'Unverified applicant should not receive submission email');
   await page.goto(new URL('/makers?q=Visual%20application%20fixture',base).href);
   assert.equal(await page.getByRole('heading',{name:draft.name,exact:true}).count(),0,'Private application appeared publicly');
 }finally{await session.close();}
 console.log('Portfolio, feed, merchant draft and private application workflow checks passed');
}finally{await browser.close();await db.$disconnect();}

