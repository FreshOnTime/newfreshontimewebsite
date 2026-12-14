/* Isolated visual fixtures only. Run before UI changes and again afterward.
 * CDP records the actual glyph fonts, not only the declared CSS fallback stack. */
import {chromium} from 'playwright';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
const base=process.env.VISUAL_BASE_URL||'http://127.0.0.1:3000';
const out=process.env.VISUAL_OUTPUT_DIR||'visual-review';
assert(['127.0.0.1','localhost'].includes(new URL(base).hostname),'Visual diagnostics must use an isolated loopback app');
assert(process.env.FRESHPICK_VISUAL_FIXTURES==='1','Isolated fixture mode required');
await fs.mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH});
const manifest=[];
const failures=[];
const samples={heading:'main h1',subheading:'main h2',body:'main p:not(.fp26-label):not([class*="kicker"])',card:'main :is(.fp26-index,.fp-curated-entry,.fp-item-card,.ws-panel,.ws-metric)',navigation:'header nav a, .ws-nav-link',button:'main button, main .fp26-action, .ws-button',label:'main label',input:'main input'};
async function capture(page,name,path,width,expectedHeading){
 const response=await page.goto(new URL(path,base).href,{waitUntil:'domcontentloaded',timeout:60000});
 assert.equal(response?.status(),200,'Unexpected response for '+path);
 await page.locator('main').waitFor({state:'visible',timeout:20000});
 if(expectedHeading)await page.getByRole('heading',{name:expectedHeading,exact:true}).waitFor({timeout:20000});
 await page.evaluate(async()=>{
  const bounded=p=>Promise.race([p,new Promise(resolve=>setTimeout(resolve,8000))]);
  await bounded(document.fonts.ready);
  await bounded(Promise.all([...document.images].map(async image=>{image.loading='eager';try{await image.decode()}catch{}})));
 });
 const client=await page.context().newCDPSession(page);
 const fonts={};
 try{
  await client.send('DOM.enable');await client.send('CSS.enable');
  for(const [kind,selector] of Object.entries(samples)){
   const locator=page.locator(selector).filter({visible:true}).first();
   if(!(await locator.count()))continue;
   await locator.evaluate((el,key)=>el.setAttribute('data-fp-font-audit',key),kind);
   const computed=await locator.evaluate(el=>{const s=getComputedStyle(el);return {family:s.fontFamily,size:s.fontSize,weight:s.fontWeight,lineHeight:s.lineHeight,letterSpacing:s.letterSpacing,color:s.color,background:s.backgroundColor};});
   const {root}=await client.send('DOM.getDocument');
   const {nodeId}=await client.send('DOM.querySelector',{nodeId:root.nodeId,selector:'[data-fp-font-audit="'+kind+'"]'});
   const platform=nodeId?await client.send('CSS.getPlatformFontsForNode',{nodeId}):{fonts:[]};
   fonts[kind]={...computed,platformFonts:platform.fonts};
   await locator.evaluate(el=>el.removeAttribute('data-fp-font-audit'));
  }
 }finally{await client.detach();}
 const loadedFonts=await page.evaluate(()=>[...document.fonts].map(f=>({family:f.family,status:f.status,weight:f.weight})));
 const file='brand-'+name+'-'+width+'.png';
 await page.screenshot({path:out+'/'+file,fullPage:true,animations:'disabled'});
 manifest.push({path,width,file,head:process.env.GITHUB_SHA||null,fonts,loadedFonts});
 const headingFonts=fonts.heading?.platformFonts||[];
 assert(headingFonts.some(f=>f.isCustomFont&&/geist/i.test(f.familyName)),'Expected actual Geist glyphs on '+name+' '+width);
 if(fonts.body?.platformFonts?.length)assert(fonts.body.platformFonts.some(f=>f.isCustomFont&&/inter/i.test(f.familyName)),'Expected actual Inter glyphs on body text: '+name+' '+width);
 console.log('Captured '+file+'; font samples: '+JSON.stringify(fonts));
}
async function signIn(page,identifier){
 await page.goto(new URL('/auth/login',base).href,{waitUntil:'domcontentloaded'});
 const response=await page.evaluate(async({identifier,password})=>{
  const result=await fetch('/api/auth/login',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({identifier,password})});
  return {ok:result.ok,status:result.status};
 },{identifier,password:process.env.VISUAL_PASSWORD});
 assert(response.ok,'Fixture login failed: '+response.status);
}
async function safely(name,fn){try{await fn();}catch(error){failures.push({name,error:String(error)});console.error(name+': '+String(error));}}
try {
 for(const width of [375,1440]){
  const options={viewport:{width,height:900},deviceScaleFactor:1,reducedMotion:'reduce'};
  const guest=await browser.newContext(options);
  try{
   const page=await guest.newPage();
   for(const [name,path] of [['home','/'],['discover','/discover'],['dining','/eat-drink'],['profile','/makers/visual-review-bakery'],['businesses','/for-businesses'],['join','/join'],['login','/auth/login']]){
    await safely(name+'-'+width,()=>capture(page,name,path,width));
   }
  }finally{await guest.close();}
  for(const [name,identifier,path,heading] of [['studio',process.env.VISUAL_LOGIN,'/dashboard','Business studio'],['admin','visual-admin@example.invalid','/admin',null]]){
   const context=await browser.newContext(options);
   try{
    await safely(name+'-'+width,async()=>{
     assert(identifier&&process.env.VISUAL_PASSWORD,'Missing isolated fixture login');
     const page=await context.newPage();
     await signIn(page,identifier);
     await capture(page,name,path,width,heading);
     assert.equal(new URL(page.url()).pathname,path,'Fixture did not reach authenticated workspace');
    });
   }finally{await context.close();}
  }
 }
}finally{
 await browser.close();
 await fs.writeFile(out+'/brand-baseline.json',JSON.stringify({screenshots:manifest,failures},null,2)+'\n');
}
assert.equal(failures.length,0,'Brand/font baseline incomplete: '+JSON.stringify(failures));
