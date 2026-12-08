import {readPublicFoodFeed} from '@/lib/publicFoodFeed';
import prisma from '@/lib/prisma';
jest.mock('@/lib/prisma',()=>({__esModule:true,default:{makerItem:{findMany:jest.fn()},blog:{findMany:jest.fn()},makerBatch:{findMany:jest.fn()},discoveryContent:{findMany:jest.fn()}}}));
const now=new Date('2026-12-09T00:00:00Z');
beforeEach(()=>{jest.clearAllMocks();for(const model of [prisma.makerItem,prisma.blog,prisma.makerBatch,prisma.discoveryContent])(model.findMany as jest.Mock).mockResolvedValue([]);});
it('filters kind and location before limiting query results',async()=>{
 await readPublicFoodFeed(now,{kind:'Business story',area:'Jaffna',page:2});
 expect(prisma.makerItem.findMany).not.toHaveBeenCalled();
 expect(prisma.makerBatch.findMany).not.toHaveBeenCalled();
 expect(prisma.discoveryContent.findMany).not.toHaveBeenCalled();
 expect(prisma.blog.findMany).toHaveBeenCalledWith(expect.objectContaining({take:49,where:expect.objectContaining({supplier:expect.objectContaining({makerTown:{contains:'Jaffna',mode:'insensitive'}})})}));
});
it('paginates deterministically without dropping entries before filtering',async()=>{
 const rows=Array.from({length:49},(_,i)=>({kind:'guide',slug:'guide-'+String(i).padStart(2,'0'),title:'Guide '+i,summary:'Summary',publishedAt:now,location:'Sri Lanka'}));
 (prisma.discoveryContent.findMany as jest.Mock).mockImplementation(({take})=>Promise.resolve(rows.slice(0,take)));
 const first=await readPublicFoodFeed(now,{kind:'Guide & culture',area:'Sri Lanka',page:1});
 const second=await readPublicFoodFeed(now,{kind:'Guide & culture',page:2});
 const last=await readPublicFoodFeed(now,{kind:'Guide & culture',page:3});
 expect(first.entries).toHaveLength(24);expect(first.more).toBe(true);expect(second.entries).toHaveLength(24);expect(second.more).toBe(true);expect(last.entries).toHaveLength(1);expect(last.more).toBe(false);
 expect(new Set([...first.entries,...second.entries,...last.entries].map(e=>e.id)).size).toBe(49);
});
it('reports partial source failures',async()=>{
 (prisma.blog.findMany as jest.Mock).mockRejectedValue(new Error('offline'));
 expect(await readPublicFoodFeed(now)).toMatchObject({partial:true});
});
