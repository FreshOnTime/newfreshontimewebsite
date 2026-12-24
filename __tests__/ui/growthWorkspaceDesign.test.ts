import {readFileSync} from 'node:fs';
const read=(p:string)=>readFileSync(p,'utf8');
it('shares charcoal and leaf palette tokens with workspace metrics',()=>{
 expect(read('app/globals.css')).toMatch(/--c-charcoal: #191c19;[\s\S]*--fp-charcoal: var\(--c-charcoal\)/);
 expect(read('app/workspaces.css')).toContain('--ws-dark: var(--fp-charcoal)');
 expect(read('app/workspaces.css')).toContain('.ws-metrics-featured');
});
it('keeps journal navigation in native document flow and groups business topics',()=>{
 const page=read('app/stories/page.tsx');
 expect(page).toContain('fp-journal-topics');
 expect(page).toContain('aria-label="Business article topics"');
 expect(page).toContain('scroll={false}');
 expect(read('components/makers/ModernMotion.tsx')).toContain("pathname === '/stories'");
});
it('uses real customer and business counts, not synthetic sales metrics',()=>{
 const route=read('app/api/discovery/account-overview/route.ts');
 expect(route).toContain('where:{userId}');
 expect(route).toContain('approvedGrowthSupplier(userId,req.user!.role)');
 expect(route).toContain('where:{supplierId');
 expect(read('components/admin/DiscoveryOverview.tsx')).toContain('Platform at a glance');
});
