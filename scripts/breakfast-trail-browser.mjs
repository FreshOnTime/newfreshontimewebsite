import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const base=process.env.VISUAL_BASE_URL||'http://localhost:3000';
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH});
try{for(const width of [390,1440]){const page=await browser.newPage({viewport:{width,height:900}});try{for(const [old,target] of [['/food-map/colombo-breakfast-trail','/locations/colombo'],['/food-passport','/saved']]){const response=await page.goto(base+old);assert.equal(response.status(),200);assert.equal(new URL(page.url()).pathname,target);}await page.goto(base+'/');assert.equal(await page.locator('#trail-title').count(),0);assert.equal(await page.getByRole('navigation',{name:'Discover FreshPick',exact:true}).getByRole('link',{name:'Trail map',exact:true}).count(),0);console.log('Legacy trail and passport redirects passed at '+width+'px');}finally{await page.close();}}}finally{await browser.close();}
