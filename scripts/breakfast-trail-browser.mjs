import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
const base=process.env.VISUAL_BASE_URL||'http://localhost:3000';
const path='/food-map/colombo-breakfast-trail';
const out=process.env.VISUAL_OUTPUT_DIR||'visual-review';
await fs.mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH});
try{
 for(const width of [390,1440]){
  const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce',...(width===390?{isMobile:true,hasTouch:true}:{})});
  try{
   await context.addInitScript(()=>{
    Object.defineProperty(navigator,'share',{configurable:true,value:async payload=>{window.__trailShare=payload;}});
    Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async text=>{window.__trailCopied=text;}}});
   });
   const page=await context.newPage();
   const tileRequests=[];
   await context.route('https://tile.openstreetmap.org/**',route=>{tileRequests.push(route.request().url());return route.abort();});
   const response=await page.goto(base+path);
   assert.equal(response.status(),200);
   await page.getByRole('heading',{name:'The Colombo Breakfast Trail',exact:true}).waitFor();
   await page.getByText('0 of 3 tried',{exact:true}).waitFor();
   const map=page.getByRole('img',{name:/Street map of Colombo 7/});
   await map.waitFor();
   assert(await map.evaluate(async img=>{await img.decode();return img.naturalWidth===640;}));
   assert.equal(await page.locator('input[type=email]').count(),0);
   assert((await map.boundingBox()).y<page.viewportSize().height);
   const stops=page.locator('article[id^="stop-"]');
   assert.equal(await stops.count(),3);
   for(let i=0;i<3;i++){
    const pin=page.getByRole('button',{name:new RegExp('^Stop '+(i+1)+':')});
    await pin.click();
    assert.equal(await pin.getAttribute('aria-pressed'),'true');
    assert(await stops.nth(i).getByRole('button',{name:'Mark as tried'}).isVisible());
    const fullMap=new URL(await page.getByRole('link',{name:'Open full map'}).getAttribute('href'));
    assert.equal(fullMap.hostname,'www.openstreetmap.org');
    assert(fullMap.searchParams.has('mlat')&&fullMap.searchParams.has('mlon'));
    const href=await stops.nth(i).getByRole('link',{name:'Directions'}).getAttribute('href');
    const dest=new URL(href);
    assert.equal(dest.hostname,'www.google.com');assert.equal(dest.searchParams.get('api'),'1');assert(dest.searchParams.get('destination').includes('Colombo 7'));
   }
   assert.deepEqual(tileRequests,[]);
   const first=stops.first();
   await first.getByRole('heading').getByRole('button').click();
   await first.getByRole('button',{name:'Save stop',exact:true}).click();
   await first.getByRole('button',{name:'Saved · remove',exact:true}).waitFor();
   await first.getByRole('button',{name:'Saved · remove',exact:true}).click();
   await first.getByRole('button',{name:'Save stop',exact:true}).waitFor();
   await first.getByRole('button',{name:'Save stop',exact:true}).click();
   await first.getByRole('button',{name:'Saved · remove',exact:true}).waitFor();
   const stamp=first.getByRole('button',{name:'Mark as tried'});
   await stamp.evaluate(el=>{el.click();el.click();});
   await page.getByText('1 of 3 tried',{exact:true}).waitFor();
   assert(await first.getByRole('button',{name:'Tried',exact:true}).isDisabled());
   await page.getByRole('button',{name:/^Stop 2:/}).click();
   await stops.nth(1).getByRole('button',{name:'Mark as tried'}).click();
   await page.getByText('2 of 3 tried',{exact:true}).waitFor();
   await page.reload();await page.getByText('2 of 3 tried',{exact:true}).waitFor();
   await page.waitForFunction(()=>document.querySelector('button[aria-label^="Stop 2:"]')?.getAttribute('aria-pressed')==='true');
   await page.getByRole('button',{name:/^Stop 1:/}).click();
   await first.getByRole('button',{name:'Saved · remove',exact:true}).waitFor();
   await page.getByRole('button',{name:'Share trail',exact:true}).click();
   const payload=await page.evaluate(()=>window.__trailShare);
   assert.deepEqual(Object.keys(payload).sort(),['title','url']);
   assert.equal(new URL(payload.url).pathname,path);
   await page.getByRole('checkbox',{name:'Include my progress in the message'}).check();
   await page.getByRole('button',{name:'Share trail',exact:true}).click();
   assert((await page.evaluate(()=>window.__trailShare.text)).includes('2 of 3'));
   await page.getByRole('checkbox',{name:'Include my progress in the message'}).uncheck();
   await page.getByRole('button',{name:'Copy link',exact:true}).click();
   assert.equal(await page.evaluate(()=>window.__trailCopied),payload.url);
   const other=await browser.newContext();
   try{const friend=await other.newPage();const shared=await friend.goto(payload.url);assert.equal(shared.status(),200);await friend.getByRole('heading',{name:'The Colombo Breakfast Trail',exact:true}).waitFor();await friend.getByText('0 of 3 tried',{exact:true}).waitFor();}finally{await other.close();}
   assert.equal(await stops.count(),3);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1),true);
   await page.screenshot({path:out+'/breakfast-trail-'+width+'.png',fullPage:true,animations:'disabled'});
   const fallback=await context.newPage();
   await fallback.route('**/images/colombo-breakfast.svg',route=>route.abort());
   await fallback.goto(base+path);
   await fallback.getByText(/Map unavailable/).waitFor();
   await fallback.locator('article').nth(2).getByRole('heading').getByRole('button').click();
   await fallback.getByRole('link',{name:'Directions',exact:true}).waitFor();
   await fallback.close();
   await page.goto(base+'/saved');await page.getByRole('link',{name:/Upali/}).waitFor();
   await page.goto(base+'/food-passport');await page.getByRole('link',{name:/Upali/}).waitFor();
   await page.goto(base+'/');
   const progress=page.getByRole('region',{name:'The Colombo Breakfast Trail'});
   await progress.getByText(/2 of 3 tried/).waitFor();
   const resume=progress.getByRole('link',{name:'Continue trail'});
   assert.equal(await resume.getAttribute('href'),path+'#stop-dept-coffee');
   await resume.click();
   await page.waitForURL(base+path+'#stop-dept-coffee');
   await page.waitForFunction(()=>document.querySelector('button[aria-label^="Stop 3:"]')?.getAttribute('aria-pressed')==='true');
   await page.getByText('2 of 3 tried',{exact:true}).waitFor();
   await stops.last().getByRole('button',{name:'Mark as tried'}).click();
   await page.getByText('3 of 3 tried',{exact:true}).waitFor();
   await page.goto(base+'/');
   await progress.getByRole('link',{name:'Revisit trail'}).waitFor();
   assert.equal(await progress.locator('[data-tried="true"]').count(),3);
   console.log('Breakfast trail guest flow passed at '+width+'px');
  }finally{await context.close();}
 }
}finally{await browser.close();}
