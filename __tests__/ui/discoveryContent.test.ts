import {readFileSync} from 'node:fs';
import {fieldNotes} from '@/lib/fieldNotes';
const read=(p:string)=>readFileSync(p,'utf8');
it('uses real reading guides on sparse directories and removes the duplicate homepage promotion shelf',()=>{
 expect(new Set(fieldNotes.map(n=>n.slug)).size).toBe(fieldNotes.length);
 for(const slug of ['a-table-for-two','the-price-on-the-jar','a-gift-worth-opening']){
  const note=fieldNotes.find(n=>n.slug===slug);
  expect(note?.sections.length).toBeGreaterThanOrEqual(3);
 }
 expect(read('components/discovery/Directory.tsx')).toContain('<GuideShelf');
 expect(read('app/page.tsx')).not.toContain('journal-first-note');
 expect(read('app/page.tsx')).not.toContain('studio-method');
 expect(read('app/page.tsx')).toContain('providers.length > 0');
 expect(read('app/makers/page.tsx')).toContain('mode="makers"');
});

it('uses a common publication shell, editorial typography and compact sparse states',()=>{
 expect(read('components/layout/AdminChromeGuard.tsx')).toContain('data-publication');
 expect(read('app/discovery.css')).toContain('--fp-serif:"Instrument Serif"');
 expect(read('components/makers/Edition.tsx')).toContain('<EditorialHeader');
 expect(read('components/discovery/Directory.tsx')).toContain('Promise.allSettled');
 expect(read('app/stories/page.tsx')).toContain('Journal topics');
 expect(read('app/for-businesses/page.tsx')).toMatch(/<BusinessExplorer\s*\/>/);
});

it('keeps products separate from businesses and restaurants in the new discovery experience',()=>{
 const directory=read('components/discovery/Directory.tsx');
 // Product results must never include imported business profiles or external editorial selections.
 expect(directory).toMatch(/const showProspects\s*=\s*!\(mode\s*===\s*['"]products['"]\s*\|\|/);
 expect(directory).toContain('prospects:showProspects?independentWhere:null');
 expect(directory).toMatch(/const showEditorial\s*=.*mode\s*!==\s*['"]products['"]/);
 expect(directory).toContain('Menu discoveries');
 expect(directory).toContain('businessType:{notIn:[...venueOnlyTypes]}');
 expect(directory).toContain("mode==='all'&&!only&&!providersOnly&&(!department||!!department.type)?prisma.blog.findMany");
 expect(read('components/discovery/BusinessExplorer.tsx')).toContain('/join?type=');
 expect(read('components/makers/MakerStudio.tsx')).toContain('Publish article in the journal');
 expect(directory).not.toContain('<GiftPlanner/>');
});

it('links groceries and dining without repeating discovery shelves', () => {
 const home=read('app/page.tsx');
 const cover=read('components/discovery/HomeCover.tsx');
 expect(cover).toContain("'/explore/groceries'");
 expect(cover).not.toMatch(/gift-business|fashion|beauty-wellness|home-living|rice-and-curry/);
 expect(cover).toContain('href="/eat-drink"');
 expect(home).toContain('contact you');
 expect(home).not.toContain('<DiscoveryRail');
 expect(home).not.toContain('<EditorialPicks');
 expect(read('components/discovery/Curated.tsx')).toContain('Not FreshPick partners');
});

it('loads the premium public finish without changing admin chrome',()=>{expect(read('app/layout.tsx')).toContain('import "./discovery-polish.css"');expect(read('components/layout/AdminChromeGuard.tsx')).toContain('publication||authentication?"tasting-room":undefined');const css=read('app/discovery.css');for(const value of ['--fp-ink:var(--c-charcoal)','--fp-green:var(--c-green-ink)','--fp-rule:var(--c-line)','--fp-footer:var(--fp-charcoal)','--fp-r-image:16px','--fp-r-panel:24px'])expect(css).toContain(value);expect(read('app/discovery-polish.css')).toContain('prefers-reduced-motion');});

it('uses compact native food-brand filters instead of repeated chip rows',()=>{const d=read('components/discovery/Directory.tsx');expect(d).toContain('Any business type');expect(d).toContain('Any food category');expect(d).not.toContain('aria-label="Browse by craft"');expect(d).toContain("mode==='dining'&&<nav");const css=read('app/discovery-polish.css');expect(css).toContain('.heritage-footer{background:var(--fp-footer)');expect(css).toContain('.fp-gift-collection');expect(css).not.toContain('--fp-cocoa');});

it('separates dining from brands and removes newsletter and gift planner',()=>{expect(read('components/discovery/Directory.tsx')).toContain('!venueOnlyTypes.some');expect(read('components/layout/Footer.tsx')).not.toContain('FooterNewsletterForm');expect(read('app/discover/page.tsx')).toContain('redirect(destination');});
it('gives directory dropdowns stable accessible names independent of their options',()=>{const directory=read('components/discovery/Directory.tsx');for(const [field,label] of [['scope','What are you looking for?'],['type','Business type'],['kind','Food category']]){expect(directory).toContain('<span id="discovery-'+field+'-label">'+label+'</span>');expect(directory).toContain('aria-labelledby="discovery-'+field+'-label"');}expect(directory).toContain('key={JSON.stringify([path,q,area,kind,type,specialty,articlesOnly,providersOnly,maxPrice,dietary,sort,only])}');});


it('honours homepage CMS settings and avoids duplicate navigation',()=>{const home=read('app/page.tsx');expect(home).toContain('config.description');expect(home).toContain('config.eyebrow');expect(home).toContain('title: config.seoTitle, description: config.seoDescription');expect(home).toContain('journal && <section');expect(home).toContain('freshpick-discovery-title');expect(home).toContain('What is FreshPick?');expect(read('components/discovery/ExploreSearch.tsx')).not.toContain('fp-quick-links');});
it('limits mixed menu and product results before splitting the current page',()=>{const directory=read('components/discovery/Directory.tsx');expect(directory).toContain('const visibleItems=items.slice(0,24)');expect(directory).toContain('const products=visibleItems.filter');expect(directory).toContain('const dishes=visibleItems.filter');expect(directory).toContain("actions={filtered?[{label:'Browse all results',href:path}");expect(directory).toContain(":[{label:'Suggest a business',href:'/contact'}");});

it('uses the public footer contact in the organization schema', () => {
  expect(read('components/layout/Footer.tsx')).toContain('mailto:${SUPPORT_EMAIL}');
  expect(read('app/layout.tsx')).toContain('"email": SUPPORT_EMAIL');
});

it('keeps independent food providers separate from editorial and live-stop discovery',()=>{
 const directory=read('components/discovery/Directory.tsx');
 expect(directory).toContain("const providersOnly=!department&&mode==='all'&&params.scope==='providers'");
 expect(directory).toContain("providersOnly?[{businessType:{in:['maker','mobile_food']}}]");
 expect(directory).toContain("const showProspects=!(mode==='products'||specialty||articlesOnly||providersOnly||");
 expect(directory).toContain("const showEditorial=!only&&!providersOnly&&");
 expect(directory).toContain('<option value="providers">Independent makers & local providers</option>');
 expect(directory).toContain('<option value="live">Live serving stops</option>');
 expect(directory).toContain("providersOnly?{scope:'providers'}");
 expect(read('app/page.tsx')).toContain('/discover?scope=providers');
});
