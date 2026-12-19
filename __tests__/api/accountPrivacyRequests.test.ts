import { NextRequest } from 'next/server';
import { GET, POST } from '@/app/api/profile/privacy/route';
import prisma from '@/lib/prisma';

jest.mock('next/server', () => jest.requireActual('next/server'));
jest.mock('@/lib/auth', () => ({ requireAuth: (handler: unknown) => handler }));
jest.mock('@/lib/prisma', () => ({ user: {findFirst:jest.fn()},contactEnquiry:{findUnique:jest.fn(),upsert:jest.fn()} }));
jest.mock('@/lib/middleware/adminAuth',()=>({checkRateLimit:()=>true,validateOrigin:()=>true}));

const request=(body:unknown)=>Object.assign(new NextRequest('http://localhost/api/profile/privacy',{
  method:'POST',body:JSON.stringify(body),
}),{user:{userId:'member'}});
const receipt={id:'12345678-abcd',status:'new',createdAt:new Date()};
beforeEach(()=>jest.clearAllMocks());

it('requires explicit confirmation from the signed-in account',async()=>{
  for(const payload of [{accountId:'member'}, {accountId:'other',confirm:true}]){
    expect((await POST(request(payload), {})).status).toBe(400);
  }
  expect(prisma.contactEnquiry.upsert).not.toHaveBeenCalled();
});

it('does not accept an unverified owner',async()=>{
  (prisma.user.findFirst as jest.Mock).mockResolvedValue(null);
  expect((await POST(request({accountId:'member',confirm:true}), {})).status).toBe(403);
  expect(prisma.contactEnquiry.upsert).not.toHaveBeenCalled();
});

it('uses an account-scoped reference and never returns internal notes',async()=>{
  (prisma.user.findFirst as jest.Mock).mockResolvedValue({firstName:'Test',email:'owner@example.invalid'});
  (prisma.contactEnquiry.upsert as jest.Mock).mockResolvedValue(receipt);
  (prisma.contactEnquiry.findUnique as jest.Mock).mockResolvedValue({...receipt,internalNotes:'private'});
  const result=await POST(request({accountId:'member',confirm:true}), {});
  expect(result.status).toBe(200);
  expect(prisma.contactEnquiry.upsert).toHaveBeenCalledWith(expect.objectContaining({
    where:{submissionId:'privacy-delete:member'},update:{},
    create:expect.objectContaining({email:'owner@example.invalid',source:'support'}),
  }));
  const read=await GET(request({}), {});
  expect(read.headers.get('Cache-Control')).toContain('no-store');
  expect(await read.json()).toEqual({request:{reference:'FP-12345678',status:'new',createdAt:receipt.createdAt.toISOString()}});
});
