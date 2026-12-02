import {readFileSync,existsSync} from 'node:fs';
const read=(p:string)=>readFileSync(p,'utf8');
it('shares the seasonal visual system across home, hub and topic pages',()=>{
 const component=read('components/discovery/SeasonalDiscovery.tsx');
 expect(component).toContain('<SeasonalHero home/>');
 expect(component).toContain('seasonal-home-title');
 expect(component).toContain('Illustrative food photography');
 expect(component).toContain('Independent editorial references');
 for(const path of ['app/seasonal/page.tsx','app/seasonal/[slug]/page.tsx']){
 const page=read(path);expect(page).toContain('<SeasonalHero');expect(page).toContain('<SeasonalPlanning');expect(page).toContain('serializeJsonLd');expect(page).toContain('pageMetadata');
 }
 for(const p of ['/images/categories/pantry-staples.webp','/images/categories/bakery.webp','/images/editorial/recipe-ingredients.webp','/images/categories/cooked-food.webp'])expect(existsSync('public'+p)).toBe(true);
});
it('retains real data, seasonal gating and honest empty states',()=>{
 const s=read('components/discovery/SeasonalDiscovery.tsx');
 expect(s).toContain('if(!showSeasonalHomepage())return null');
 expect(s).toContain('await seasonalItems(topic,limit)');
 expect(s).toContain('referencesFor(topic?.slug)');
 expect(s).toContain('No matching seasonal products');
 expect(s).toContain('aria-current={current===t.slug');
 const css=read('app/discovery-polish.css');expect(css).toContain('--season-ink:#181c19');expect(css).toContain('--season-leaf:#c8edaa');expect(css).toContain('prefers-reduced-motion:reduce');
});
