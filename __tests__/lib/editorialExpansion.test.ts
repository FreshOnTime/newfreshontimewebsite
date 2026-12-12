import {readFileSync} from 'node:fs';
import {fieldNotes,notePath} from '@/lib/fieldNotes';
import {wellbeingFieldNotes} from '@/lib/wellbeingFieldNotes';
const migration='prisma/migrations/20261203080000_food_guide_atlas_expansion/migration.sql';
it('adds exactly 30 guides and 15 dishes without replacing existing CMS content',()=>{
 const sql=readFileSync(migration,'utf8');
 const rows=[...sql.matchAll(/^\('fp-(guide|dish)-[^']+','(guide|dish)','([^']+)'/gm)];
 expect(rows.filter(r=>r[2]==='guide')).toHaveLength(30);
 expect(rows.filter(r=>r[2]==='dish')).toHaveLength(15);
 expect(new Set(rows.map(r=>r[2]+':'+r[3])).size).toBe(45);
 expect(sql).toContain('ON CONFLICT ("kind","slug") DO NOTHING');
 expect(sql).not.toMatch(/,'event','/);
});
it('registers nine independent, sourced journal articles under three editorial topics',()=>{
 expect(wellbeingFieldNotes).toHaveLength(9);
 expect(new Set(fieldNotes.map(n=>n.slug)).size).toBe(fieldNotes.length);
 for(const category of ['Healthy festive edit','Healthy food & wellbeing','Business insights']){
  expect(wellbeingFieldNotes.filter(n=>n.category===category)).toHaveLength(3);
 }
 for(const note of wellbeingFieldNotes){
  expect(fieldNotes).toContain(note);
  expect(notePath(note)).toBe('/stories/'+note.slug);
  expect(note.sections.length).toBeGreaterThanOrEqual(3);
  expect(note.sources?.length).toBeGreaterThan(0);
  expect(note.sources?.every(s=>s.url.startsWith('https://'))).toBe(true);
 }
});
it('keeps event inspiration separate from confirmed events and restores all published Atlas dishes',()=>{
 const page=readFileSync('app/experiences/page.tsx','utf8');
 expect(page).toContain('Outing inspiration, not scheduled events');
 expect(page).toContain('No upcoming events published yet.');
 expect(page).toContain('styles.page');
 expect(readFileSync('app/food-atlas/page.tsx','utf8')).not.toContain("d.slug!=='kiribath'");
});
