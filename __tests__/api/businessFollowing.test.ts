import type {NextRequest} from 'next/server';
import {GET,PUT} from '@/app/api/discovery/following/route';
import prisma from '@/lib/prisma';
jest.mock('@/lib/auth',()=>({requireAuth:(handler:unknown)=>handler}));
jest.mock('@/lib/middleware/adminAuth',()=>({validateOrigin:jest.fn(()=>true),checkRateLimit:jest.fn(()=>true)}));
jest.mock('@/lib/prisma',()=>({__esModule:true,default:{supplier:{findFirst:jest.fn()},businessFollow:{findUnique:jest.fn(),count:jest.fn(),createMany:jest.fn(),deleteMany:jest.fn()},$transaction:jest.fn()}}));
const db=prisma as unknown as {supplier:{findFirst:jest.Mock};businessFollow:{findUnique:jest.Mock;count:jest.Mock;createMany:jest.Mock;deleteMany:jest.Mock};$transaction:jest.Mock};
const input={accountId:'owner',supplierId:'business',following:true};
function req(body?:unknown){return Object.assign(new Request('http://localhost/api/discovery/following'+(body===undefined?'?supplierId=business':''),body===undefined?{}:{method:'PUT',body:JSON.stringify(body)}),{user:{userId:'owner',role:'customer'}}) as unknown as NextRequest;}
beforeEach(()=>{jest.clearAllMocks();db.supplier.findFirst.mockResolvedValue({id:'business'});db.businessFollow.findUnique.mockResolvedValue(null);db.businessFollow.count.mockResolvedValue(0);db.$transaction.mockImplementation(fn=>fn(db));});
it('looks up only current account follow status',async()=>{expect((await GET(req(),{})).status).toBe(200);expect(db.businessFollow.findUnique).toHaveBeenCalledWith(expect.objectContaining({where:{userId_supplierId:{userId:'owner',supplierId:'business'}}}));});
it('rejects mismatched accounts',async()=>{expect((await PUT(req({...input,accountId:'other'}),{})).status).toBe(409);expect(db.$transaction).not.toHaveBeenCalled();});
it('refuses to follow unavailable businesses',async()=>{db.supplier.findFirst.mockResolvedValue(null);expect((await PUT(req(input),{})).status).toBe(404);expect(db.businessFollow.createMany).not.toHaveBeenCalled();});
it('follows a verified public business under current owner',async()=>{expect((await PUT(req(input),{})).status).toBe(200);expect(db.businessFollow.createMany).toHaveBeenCalledWith({data:[{userId:'owner',supplierId:'business'}],skipDuplicates:true});});
it('unfollows only the current account',async()=>{expect((await PUT(req({...input,following:false}),{})).status).toBe(200);expect(db.businessFollow.deleteMany).toHaveBeenCalledWith({where:{userId:'owner',supplierId:'business'}});});
