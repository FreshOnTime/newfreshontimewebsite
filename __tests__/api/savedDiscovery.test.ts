import type {NextRequest} from 'next/server';
import {GET,PUT} from '@/app/api/discovery/saved/route';
import prisma from '@/lib/prisma';
jest.mock('@/lib/auth',()=>({requireAuth:(handler:unknown)=>handler}));
jest.mock('@/lib/middleware/adminAuth',()=>({validateOrigin:jest.fn(()=>true),checkRateLimit:jest.fn(()=>true)}));
jest.mock('@/lib/prisma',()=>({__esModule:true,default:{savedDiscovery:{findMany:jest.fn(),createMany:jest.fn(),deleteMany:jest.fn()},$transaction:jest.fn()}}));
const db=prisma as unknown as {savedDiscovery:{findMany:jest.Mock;createMany:jest.Mock;deleteMany:jest.Mock};$transaction:jest.Mock};
const pick={href:'/makers/cake',title:'Cake',kind:'Bakery'};
function request(body?:unknown){return Object.assign(new Request('http://localhost/api/discovery/saved',body===undefined?{}:{method:'PUT',body:JSON.stringify(body)}),{user:{userId:'owner',role:'customer'}}) as unknown as NextRequest;}
beforeEach(()=>{jest.clearAllMocks();db.savedDiscovery.findMany.mockResolvedValue([]);db.$transaction.mockImplementation(fn=>fn(db));});
it('reads only the current account',async()=>{expect((await GET(request(),{})).status).toBe(200);expect(db.savedDiscovery.findMany).toHaveBeenCalledWith(expect.objectContaining({where:{userId:'owner'}}));});
it('rejects changed account before any write',async()=>{expect((await PUT(request({action:'save',accountId:'other',pick}),{})).status).toBe(409);expect(db.$transaction).not.toHaveBeenCalled();});
it('imports idempotently under the verified owner',async()=>{expect((await PUT(request({action:'import',accountId:'owner',picks:[pick,pick]}),{})).status).toBe(200);expect(db.savedDiscovery.createMany).toHaveBeenCalledWith({data:[{...pick,userId:'owner'}],skipDuplicates:true});});
it('removes only a matching owner and path',async()=>{expect((await PUT(request({action:'remove',accountId:'owner',href:pick.href}),{})).status).toBe(200);expect(db.savedDiscovery.deleteMany).toHaveBeenCalledWith({where:{userId:'owner',href:pick.href}});});
