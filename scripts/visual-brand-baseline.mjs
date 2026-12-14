/* Capture the same production-build fixtures before and after UI changes.
 * Keep this independent of the longer functional browser suites so their
 * failures cannot suppress visual evidence. Never use production credentials. */
import {chromium} from 'playwright';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
const base=process.env.VISUAL_BASE_URL||'http://127.0.0.1:3000';
const out=process.env.VISUAL_OUTPUT_DIR||'visual-review';
await fs.mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH});
const manifest=[];
try {
 for(const width of [375,1440]){
  const page=await browser.newPage({viewport:{width,height:900},deviceScaleFactor:1,reducedMotion:'reduce'});
  try{
   for(const [name,path] of [['home','/'],['businesses','/for-businesses'],['join','/join'],['login','/auth/login']]){
    const response=await page.goto(base+path,{waitUntil:'domcontentloaded',timeout:60000});
    assert.equal(response?.status(),200,'Unexpected response for '+path);
    await page.locator('main').waitFor({state:'visible',timeout:20000});
    await page.evaluate(async()=>{
     const bounded=p=>Promise.race([p,new Promise(resolve=>setTimeout(resolve,8000))]);
     await bounded(document.fonts.ready);
     await bounded(Promise.all([...document.images].map(async image=>{image.loading='eager';try{await image.decode()}catch{}})));
    });
    const file='brand-'+name+'-'+width+'.png';
    await page.screenshot({path:out+'/'+file,fullPage:true,animations:'disabled'});
    manifest.push({path,width,file,head:process.env.GITHUB_SHA||null});
    console.log('Captured '+file);
   }
  }finally{await page.close();}
 }
}finally{
 await browser.close();
 await fs.writeFile(out+'/brand-baseline.json',JSON.stringify(manifest,null,2)+'\n');
}
