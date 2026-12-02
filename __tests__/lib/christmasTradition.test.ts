import {christmasTradition as t,christmasReviewedAt} from '@/lib/christmasTradition';
import {isPublicSitemapPath} from '@/lib/sitemapPaths';
import {fieldNotes,notePath} from '@/lib/fieldNotes';
it('has an evergreen public cultural URL, distinct from shopping guides',()=>{expect(isPublicSitemapPath(t.path)).toBe(true);expect(t.summary.length).toBeLessThanOrEqual(155);expect(t.sections.length).toBeGreaterThanOrEqual(5);expect(t.sources.length).toBeGreaterThanOrEqual(5);for(const s of t.sections){if(s.source!==null)expect(t.sources[s.source]).toBeDefined();}expect(t.related.some(r=>fieldNotes.some(n=>notePath(n)===r.path))).toBe(true);expect(christmasReviewedAt.toISOString()).toBe('2026-12-01T18:30:00.000Z');});
