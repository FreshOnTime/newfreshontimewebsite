jest.mock('next/server', () => jest.requireActual('next/server'));
import {NextRequest} from 'next/server';
import {POST} from '@/app/api/newsletter/subscribe/route';
import prisma from '@/lib/prisma';
import {verifyToken} from '@/lib/auth';
import {sendNewsletterEmail} from '@/lib/newsletterSender';
jest.mock('@/lib/prisma',()=>({__esModule:true,default:{subscriber:{findUnique:jest.fn()},user:{findUnique:jest.fn()},newsletterConfirmation:{deleteMany:jest.fn(),upsert:jest.fn()}}}));
jest.mock('@/lib/auth',()=>({verifyToken:jest.fn()}));
jest.mock('@/lib/middleware/rateLimiter',()=>({isRateLimited:()=>false,makeKey:()=>''}));
jest.mock('@/lib/newsletterSender',()=>({newsletterSenderConfigured:()=>true,sendNewsletterEmail:jest.fn()}));
const request=()=>new NextRequest('http://localhost/api/newsletter/subscribe',{method:'POST',body:JSON.stringify({email:'member@example.invalid',source:'homepage',consent:true})});
beforeEach(()=>{jest.clearAllMocks();(prisma.subscriber.findUnique as jest.Mock).mockResolvedValue({isActive:true,newsletterConfirmedAt:new Date()});(verifyToken as jest.Mock).mockResolvedValue(null);});
it('does not disclose another person’s subscription to guests or unrelated accounts',async()=>{
 const guest=await (await POST(request())).json();expect(guest.alreadySubscribed).toBeUndefined();
 (verifyToken as jest.Mock).mockResolvedValue({userId:'other'});
 (prisma.user.findUnique as jest.Mock).mockResolvedValue({email:'other@example.invalid',isEmailVerified:true,isBanned:false});
 expect(await (await POST(request())).json()).toEqual(guest);
 expect(sendNewsletterEmail).not.toHaveBeenCalled();
});
it('gives the verified owner an explicit duplicate confirmation without sending another email',async()=>{
 (verifyToken as jest.Mock).mockResolvedValue({userId:'member'});
 (prisma.user.findUnique as jest.Mock).mockResolvedValue({email:'member@example.invalid',isEmailVerified:true,isBanned:false});
 expect(await (await POST(request())).json()).toMatchObject({ok:true,alreadySubscribed:true});
 expect(sendNewsletterEmail).not.toHaveBeenCalled();
});
