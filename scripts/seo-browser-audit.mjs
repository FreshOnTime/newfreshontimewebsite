/* Run against the built app and isolated editorial fixtures, or a deployed site. */
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {chromium} from 'playwright';
const base=process.env.VISUAL_BASE_URL||process.env.BASE_URL||'http://localhost:3000';
const configuredBase=(process.env.NEXT_PUBLIC_SITE_URL||'https://www.freshpick.lk').replace(/\/+$/,'');
const canonicalBase=/^https?:\/\/(?:www\.)?freshpick\.lk$/i.test(configuredBase)?'https://www.freshpick.lk':configuredBase;
const groceryGuides=['/guides/fresh-groceries-sri-lanka','/guides/online-grocery-shopping-sri-lanka','/guides/fresh-vegetables-fruit-colombo','/guides/food-prices-sri-lanka','/guides/farms-local-food-producers-sri-lanka'];
const routes=['/traditions','/guides','/','/food-guide','/join','/for-businesses','/help','/guides/school-snack-planning','/discover','/eat-drink','/makers','/food-products','/gifting','/how-it-works','/explore','/explore/coffee-cafes','/explore/bakeries','/explore/groceries','/explore/farms','/explore/mobile-food','/experiences','/countries','/about','/locations/colombo','/food-atlas','/food-atlas/kottu','/guides/hoppers-vs-string-hoppers','/traditions/avurudu-food-traditions','/stories/the-bread-window','/editorial-policy','/newsletter','/explore/produce',...groceryGuides];
const browser=await chromium.launch({headless:true});
const report=[];
try{
 const page=await browser.newPage({viewport:{width:390,height:844}});
 const sitemap=await page.request.get(new URL('/sitemap.xml',base).href);assert.equal(sitemap.status(),200);
 const xml=await sitemap.text();
 const urls=await page.evaluate(text=>[...new DOMParser().parseFromString(text,'application/xml').getElementsByTagName('loc')].map(n=>n.textContent),xml);
 assert(urls.length>0,'Empty sitemap');assert(urls.every(u=>new URL(u).origin===canonicalBase),'Mixed canonical hosts in sitemap');assert.equal(new Set(urls).size,urls.length,'Duplicate sitemap URLs');
 assert(!urls.some(u=>/\/(admin|dashboard|api|auth|profile|refund)(\/|$)/.test(new URL(u).pathname)),'Private or legacy URLs in sitemap');
 assert(!urls.some(url => new URL(url).pathname === '/food-tools'), 'Retired food tools page is in the sitemap');
 const retiredTools = await page.request.get(new URL('/food-tools', base).href, { maxRedirects: 0 });
 assert.equal(retiredTools.status(), 308);
 assert.equal(new URL(retiredTools.headers().location, base).pathname, '/guides');
 for(const [from,to] of [['/products','/food-products'],['/categories','/explore'],['/collections','/explore'],['/about-us','/about'],['/food-map','/discover']]){
  const result=await page.request.get(new URL(from,base).href,{maxRedirects:0});
  assert.equal(result.status(),308,'Permanent redirect required: '+from);
  assert.equal(new URL(result.headers().location,base).pathname,to);
 }
 const robots=await page.request.get(new URL('/robots.txt',base).href);assert.equal(robots.status(),200);
 const rules=await robots.text();assert(rules.includes('Sitemap: '+canonicalBase+'/sitemap.xml'));assert(!/^Disallow:\s*\/\s*$/m.test(rules),'Unexpected full site crawl block');
 const titles=new Set();
 for(const path of routes){
  const row={path,checks:{},errors:[]};report.push(row);
  try{
   const response=await page.goto(new URL(path,base).href,{waitUntil:'domcontentloaded',timeout:30000});
   assert.equal(response?.status(),200);const html=await response.text();assert(html.includes('<h1'),'Missing server-rendered headline');await page.locator('main h1').first().waitFor();
   await page.locator('link[rel=canonical]').first().waitFor({state:'attached'});
   const data=await page.evaluate(()=>({title:document.title,description:document.querySelector('meta[name=description]')?.getAttribute('content'),canonical:[...document.querySelectorAll('link[rel=canonical]')].map(x=>x.getAttribute('href')),robots:document.querySelector('meta[name=robots]')?.getAttribute('content')||'',h1:document.querySelectorAll('main h1').length,schemas:[...document.querySelectorAll('script[type="application/ld+json"]')].map(x=>JSON.parse(x.textContent||''))}));
   const schemaNodes=data.schemas.flatMap(s=>Array.isArray(s['@graph'])?s['@graph']:[s]);
   const check=(key,value)=>{row.checks[key]=Boolean(value);if(!value)row.errors.push(key);};
   const titleKey=data.title.trim().toLowerCase().replace(/\s+/g,' ');
   check('title',titleKey&&!titles.has(titleKey));titles.add(titleKey);
   if(['/food-atlas','/guides','/traditions'].includes(path)){
    const intro=page.locator('main section[aria-labelledby="knowledge-intro-title"]');
    await intro.waitFor({state:'visible'});
    check('visible knowledge answer',await intro.locator('h2').count()===1&&await intro.locator('p').count()===1);
    check('knowledge cluster links',await intro.getByRole('link').count()===3);
    const targets=await intro.getByRole('link').evaluateAll(links=>links.map(a=>a.getAttribute('href')));
    check('knowledge links in canonical sitemap',targets.every(href=>href&&href.startsWith('/')&&urls.includes(canonicalBase+href)));
   }
   if(path==='/food-guide'){
    const guide=page.locator('main section[aria-labelledby="meal-guide"]');
    const list=data.schemas.find(s=>s['@type']==='CollectionPage')?.mainEntity?.itemListElement||[];
    const visible=await guide.locator('article a[href]').evaluateAll(links=>links.map(link=>link.getAttribute('href')));
    check('three meal choices',await guide.locator('article').count()===3);
    check('local names',await guide.locator('[lang=si]').count()>0&&await guide.locator('[lang=ta]').count()>0);
    check('published guide links match structured data',list.length>0&&JSON.stringify(list.map(i=>i.url))===JSON.stringify(visible.map(href=>canonicalBase+href))&&list.every(i=>urls.includes(i.url)));
    check('Colombo itinerary',await page.locator('main a[href="/locations/colombo"]').count()>0);
   }
   if(path==='/guides/school-snack-planning'){
    check('contextual guide links',await page.locator('main section[aria-labelledby="more-guides"] a[href="/guides/safe-packed-lunch"]').count()===1);
   }
   if(path==='/countries'){check('coverage transparency',await page.getByText('Available now',{exact:true}).count()===1);}
   if (path === '/') {
    check('discovery identity', /Sri Lanka/i.test(data.title) && /businesses/i.test(data.description || ''));
    const identity = page.getByRole('heading', { name: 'What is FreshPick?', exact: true });
    await identity.waitFor({ state: 'visible' });
    check('homepage identity section', await identity.count() === 1);
    const disclosure=page.locator('main details').filter({has:page.getByText('Explore all FreshPick experiences',{exact:true})});check('discoverable homepage journey disclosure',await disclosure.count()===1&&await disclosure.locator('summary').isVisible());await disclosure.locator('summary').focus();await disclosure.locator('summary').press('Enter');await disclosure.locator('summary').evaluate(el=>el.blur());
    const start=page.locator('main [data-discovery-start]:visible');check('six first-visit journeys',await start.locator('article').count()===6);
    for(const href of ['/discover','/food-feed','/makers','/ask-freshpick','/drops','/live','/food-atlas','/guides','/stories','/newsletter'])check('homepage discovery '+href,await start.locator('a[href="'+href+'"]:visible').count()===1);
    check('quick shortcuts',await page.getByRole('navigation',{name:'Quick discovery shortcuts'}).getByRole('link').count()===3);
    const newsletter=page.locator('main [data-home-section="newsletter"]:visible');await newsletter.waitFor();check('homepage newsletter',await newsletter.count()===1);check('homepage newsletter consent',await newsletter.getByRole('checkbox').count()===1&&await newsletter.getByRole('button',{name:'Subscribe for free'}).isDisabled());check('homepage newsletter details',await newsletter.getByRole('link',{name:'About the newsletter'}).getAttribute('href')==='/newsletter');check('explicit discovery model', /independent directory of local food businesses in Sri Lanka/i.test(await page.locator('main [aria-labelledby="freshpick-discovery-title"]:visible').innerText()));
   }
   if(['/discover','/eat-drink','/makers','/food-products','/gifting'].includes(path)){const heading=page.locator('main #discovery-next-steps:visible');await heading.waitFor();check('answer-ready discovery',await heading.count()===1);check('related discovery links',await page.getByRole('navigation',{name:'Related food discoveries'}).getByRole('link').count()>=3);}
   if(['/explore/groceries','/explore/produce','/explore/farms','/locations/colombo'].includes(path)){const guides=page.locator('main section[aria-label="Grocery and produce buying guides"]:visible');await guides.waitFor();check('linked grocery guides',await guides.getByRole('link').count()>=3);}
   if(['/explore/groceries','/explore/produce','/explore/farms'].includes(path)){const references=page.locator('main section[aria-labelledby="grocery-source-heading"]:visible');await references.waitFor();check('official source directory',await references.locator('article').count()===(path==='/explore/groceries'?5:3));check('external source links',await references.locator('article h3 a[href^="https://"]').count()===(path==='/explore/groceries'?5:3));}
   if(groceryGuides.includes(path)){const article=schemaNodes.find(s=>s['@type']==='Article');check('grocery guide citations',Array.isArray(article?.citation)&&article.citation.length>=2);check('source links visible',await page.locator('main .fp26-reading a[href^="https://"]:visible').count()>=2);check('related grocery destinations',await page.getByRole('navigation',{name:'Related grocery discovery'}).getByRole('link').count()===3);check('editorial dates',article?.datePublished&&article?.dateModified&&await page.locator('main time[datetime]:visible').count()===1);}
   if(path==='/newsletter'){const form=page.locator('main form');check('newsletter consent',await form.getByRole('checkbox').count()===1);check('newsletter submit gated by consent',await form.getByRole('button',{name:'Subscribe for free'}).isDisabled());check('newsletter signup email',await form.getByRole('textbox',{name:'Email address'}).count()===1);}
   if(path==='/how-it-works')check('clear delivery distinction',await page.getByRole('heading',{name:'Is FreshPick a grocery delivery service?',exact:true}).count()===1);
   await page.mouse.move(0,0);
   const primary=await page.locator('main .fp26-action:visible,main .fp26-search button:visible,main .fp-contact-submit:visible').evaluateAll(els=>els.map(el=>({
     businessHero: !!el.closest('.fp-business-hero'),
     main: !!el.closest('.fp-finder-search,[data-home-section="business"]'),
     bg:getComputedStyle(el).backgroundColor,
     fg:getComputedStyle(el).color,
   })));
   check('primary action palette',primary.every(v=>path==='/for-businesses'&&v.businessHero
     ? v.bg==='rgb(25, 28, 25)'&&v.fg==='rgb(255, 255, 255)'
     : v.bg===(v.main?'rgb(244, 151, 26)':'rgb(185, 237, 147)')&&v.fg==='rgb(25, 28, 25)'));
   check('description',data.description?.trim());
   // The origin with or without a final slash denotes the same homepage URL.
   const expectedCanonical=canonicalBase+path;
   const canonicalMatches=path==='/' ? [canonicalBase,expectedCanonical].includes(data.canonical[0]) : data.canonical[0]===expectedCanonical;
   check('canonical',data.canonical.length===1&&canonicalMatches);
   if(!row.checks.canonical)row.errors.push(`Expected ${expectedCanonical}; received ${JSON.stringify(data.canonical)}`);
   check('indexable',!data.robots.includes('noindex'));
   check('sitemap',urls.includes(canonicalBase+path));
   check('single H1',data.h1===1);check('RSS discovery',await page.locator('link[rel=alternate][type="application/rss+xml"]').count()>0);check('JSON-LD',data.schemas.length>0&&data.schemas.every(s=>s['@context']==='https://schema.org'));
   if(['/food-atlas/kottu','/guides/hoppers-vs-string-hoppers','/traditions/avurudu-food-traditions'].includes(path)){const article=schemaNodes.find(s=>s['@type']==='Article');check('article dates and source',article?.datePublished&&article?.dateModified&&article?.citation&&article?.author?.url);check('visible modification date',await page.locator('main time[datetime]').count()>0);}
  }catch(e){row.errors.push(String(e.message));}
 }
 for(const path of ['/food-atlas?q=kottu','/explore/bakeries?area=Colombo','/explore/groceries?area=Colombo','/refund','/newsletter/confirm','/newsletter/unsubscribe']){
  const row={path,checks:{},errors:[]};report.push(row);
  try{await page.goto(new URL(path,base).href,{waitUntil:'domcontentloaded'});await page.locator('meta[name=robots]').first().waitFor({state:'attached'});const robots=await page.locator('meta[name=robots]').first().getAttribute('content');if(!robots?.includes('noindex'))row.errors.push('Expected noindex');}catch(e){row.errors.push(String(e.message));}
 }
 const feed=await page.request.get(new URL('/feed.xml',base).href);assert.equal(feed.status(),200);
 const feedXml=await feed.text();assert(await page.evaluate(text=>!new DOMParser().parseFromString(text,'application/xml').querySelector('parsererror'),feedXml),'Invalid feed XML');
 const llms=await page.request.get(new URL('/llms.txt',base).href);assert.equal(llms.status(),200);
 const links = await llms.text();
 assert(links.includes(canonicalBase+'/editorial-policy'));
 assert(!links.includes('/food-tools'), 'Retired food tools page is in the public index');
}finally{await browser.close();await fs.mkdir('visual-review',{recursive:true});await fs.writeFile('visual-review/seo-audit.json',JSON.stringify(report,null,2));}
for(const row of report)console.log(row.errors.length?'FAIL':'PASS',row.path,row.errors.join('; '));
assert(report.every(r=>!r.errors.length),'SEO browser checks failed; see visual-review/seo-audit.json');
