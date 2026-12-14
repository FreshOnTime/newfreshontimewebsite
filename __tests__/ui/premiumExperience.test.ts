import {readFileSync} from 'node:fs';
const read=(path:string)=>readFileSync(path,'utf8');
it('loads actual Geist, Inter and multilingual fonts at build time',()=>{
 const layout=read('app/layout.tsx');
 expect(layout).toContain('from "next/font/google"');
 for(const family of ['Geist','Inter','Noto_Sans_Sinhala','Noto_Sans_Tamil'])expect(layout).toContain(family+'({');
 expect(layout).toContain('geist.variable, inter.variable, sinhala.variable, tamil.variable');
 expect(layout.indexOf('premium-experience.css')).toBeGreaterThan(layout.indexOf('workspaces.css'));
});
it('uses a single panoramic hero image with accessible manual controls',()=>{
 const hero=read('components/discovery/DiscoveryHeroCarousel.tsx');
 expect(hero.match(/<Image\b/g)).toHaveLength(1);
 expect(hero).not.toContain('photos.map');
 expect(hero).toContain('Previous discovery');expect(hero).toContain('Next discovery');
 expect(read('components/discovery/HomeCover.module.css')).toContain('font-size:42px!important');
});
it('uses only owner-supplied business media and an honest no-photo fallback',()=>{
 const card=read('components/discovery/PremiumBusinessCard.tsx');
 expect(card).toContain('businessMediaSource(cover)');
 expect(card).toContain('fp-card-placeholder');
 expect(card).toContain('Owner-managed');
 expect(card).not.toContain('/images/editorial/');
 expect(read('components/discovery/Curated.tsx')).toContain('Editorial listing');
 expect(read('app/page.tsx')).toContain('shape="square"');
 expect(read('components/discovery/Directory.tsx')).toContain('<PremiumBusinessCard');
});
it('keeps one homepage newsletter, a compact footer and the original brand artwork',()=>{
 expect(read('app/page.tsx').match(/<HomeNewsletter\b/g)).toHaveLength(1);
 expect(read('components/newsletter/FooterInvitation.tsx')).toContain("['/', '/newsletter'");
 expect(read('components/layout/Footer.tsx')).toContain('md:grid-cols-4');
 const svg=read('public/brand/freshpick-wordmark.svg');expect(svg).toContain('#61B547');expect(svg).toContain('#F4971A');
});
