jest.mock('next/server', () => jest.requireActual('next/server'));
import {NextRequest} from 'next/server';
import {POST} from '@/app/api/admin/support-email/route';
import prisma from '@/lib/prisma';
import {validateOrigin,checkRateLimit} from '@/lib/middleware/adminAuth';
import {processEmailOutbox} from '@/lib/services/emailOutboxService';
import {supportEmailKey,supportEmailFingerprint} from '@/lib/supportEmail';
jest.mock('@/lib/middleware/adminAuth',()=>({requireAdminSimple:(handler:(request:NextRequest)=>Promise<Response>)=>(request:NextRequest)=>handler(Object.assign(request,{user:{userId:'admin'}})),validateOrigin:jest.fn(),checkRateLimit:jest.fn(),logAuditAction:jest.fn()}));
jest.mock('@/lib/prisma',()=>({__esModule:true,default:{contactEnquiry:{findUnique:jest.fn()},user:{findFirst:jest.fn()},emailOutbox:{createMany:jest.fn(),findUnique:jest.fn()}}}));
jest.mock('@/lib/services/emailOutboxService',()=>({processEmailOutbox:jest.fn()}));
const submissionId='00000000-0000-4000-8000-000000000000',email='member@example.invalid',subject='Support reply',content='Your application is ready to review.';
const id=supportEmailKey('admin',submissionId),dedupeKey=id+':'+supportEmailFingerprint(email,subject,content);
const body={recipientId:'member',submissionId,expectedEmail:email,subject,content,confirmed:true};
const request=(value:unknown=body)=>new NextRequest('http://localhost/api/admin/support-email',{method:'POST',body:JSON.stringify(value)});
const oldKey=process.env.SENDGRID_API_KEY,oldFrom=process.env.SENDGRID_FROM_EMAIL;
beforeEach(()=>{jest.clearAllMocks();process.env.SENDGRID_API_KEY='test';process.env.SENDGRID_FROM_EMAIL='sender@example.invalid';(validateOrigin as jest.Mock).mockReturnValue(true);(checkRateLimit as jest.Mock).mockReturnValue(true);(prisma.user.findFirst as jest.Mock).mockResolvedValue({email});(prisma.emailOutbox.createMany as jest.Mock).mockResolvedValue({count:1});(prisma.emailOutbox.findUnique as jest.Mock).mockResolvedValue({id,dedupeKey,status:'sent'});});
afterAll(()=>{if(oldKey===undefined)delete process.env.SENDGRID_API_KEY;else process.env.SENDGRID_API_KEY=oldKey;if(oldFrom===undefined)delete process.env.SENDGRID_FROM_EMAIL;else process.env.SENDGRID_FROM_EMAIL=oldFrom;});
it('uses the verified stored recipient and stable queue ID',async()=>{
 const response=await POST(request());expect(response.status).toBe(201);expect(await response.json()).toMatchObject({ok:true,status:'sent',reference:id});
 expect(prisma.user.findFirst).toHaveBeenCalledWith(expect.objectContaining({where:{id:'member',isBanned:false,isEmailVerified:true}}));
 expect(prisma.emailOutbox.createMany).toHaveBeenCalledWith(expect.objectContaining({skipDuplicates:true,data:[expect.objectContaining({id,dedupeKey,recipient:email})]}));
});
it('rejects a changed recipient before writing',async()=>{
 (prisma.user.findFirst as jest.Mock).mockResolvedValue({email:'changed@example.invalid'});
 expect((await POST(request())).status).toBe(409);expect(prisma.emailOutbox.createMany).not.toHaveBeenCalled();
});
it('rejects invalid origin and an unconfirmed email',async()=>{
 (validateOrigin as jest.Mock).mockReturnValueOnce(false);expect((await POST(request())).status).toBe(403);
 expect((await POST(request({...body,confirmed:false}))).status).toBe(400);expect(prisma.emailOutbox.createMany).not.toHaveBeenCalled();
});
it('does not resend a provider-accepted replay and rejects a reused key for different content',async()=>{
 (prisma.emailOutbox.createMany as jest.Mock).mockResolvedValue({count:0});expect((await POST(request())).status).toBe(200);
 expect(processEmailOutbox).not.toHaveBeenCalled();expect((await POST(request({...body,content:'Different message'}))).status).toBe(409);
});
