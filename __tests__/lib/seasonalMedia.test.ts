import {seasonalMedia,findSeasonalMedia} from '@/lib/seasonalMedia';
import {seasonalFieldNotes} from '@/lib/seasonalFieldNotes';
import {seasonalTopics} from '@/lib/seasonalDiscovery';
it('uses distinct relevant image sources with credits for every seasonal topic and note',()=>{expect(new Set(Object.values(seasonalMedia).map(m=>m.src)).size).toBe(5);for(const topic of seasonalTopics)expect(seasonalMedia).toHaveProperty(topic.slug);for(const n of seasonalFieldNotes){const m=findSeasonalMedia(n.image);expect(m).toBeDefined();expect(n.alt).toBe(m?.alt);}expect(seasonalMedia['christmas-cakes'].alt).toContain('Sri Lankan love cake');expect(seasonalMedia['festive-high-tea'].alt).toContain('Afternoon tea');});
