import { NextResponse, type NextRequest } from 'next/server';
import { POST as login } from '@/app/api/auth/login/route';
import { POST as signin } from '@/app/api/auth/signin/route';
import { POST as register } from '@/app/api/auth/register/route';
import { POST as signup } from '@/app/api/auth/signup/route';
import { authService } from '@/lib/services/authService';
import { setAuthCookies } from '@/lib/utils/cookies';
import { sendVerificationEmail } from '@/lib/services/mailService';
import { supabaseAuthEnabled, startManagedSignup, managedSignupSchema, managedPasswordLogin, managedSessionResponse } from '@/lib/supabaseAuth';
import prisma from '@/lib/prisma';
import { ACCESS_SECONDS, DAY_SECONDS } from '@/lib/sessionPolicy';
jest.mock('@/lib/services/authService',()=>({authService:{login:jest.fn(),signup:jest.fn()}}));
jest.mock('@/lib/utils/cookies',()=>({setAuthCookies:jest.fn()}));
jest.mock('@/lib/utils/rateLimit',()=>({withRateLimit:(handler:unknown)=>handler}));
jest.mock('@/lib/services/mailService',()=>({sendVerificationEmail:jest.fn()}));
jest.mock('@/lib/prisma',()=>({__esModule:true,default:{emailToken:{create:jest.fn()},user:{findFirst:jest.fn()}}}));
jest.mock('bcryptjs',()=>({hash:jest.fn()}));
jest.mock('@/lib/supabaseAuth',()=>({supabaseAuthEnabled:jest.fn(),startManagedSignup:jest.fn(),managedSignupSchema:{safeParse:jest.fn()},managedPasswordLogin:jest.fn(),managedSessionResponse:jest.fn(),managedError:jest.fn()}));
import bcrypt from 'bcryptjs';
const request=(body:unknown)=>({json:async()=>body}) as NextRequest;
const malformed=()=>({json:async()=>{throw new SyntaxError('bad JSON');}}) as unknown as NextRequest;
const registration={firstName:'Customer',phoneNumber:'0771234567',password:'StrongPassword1',registrationAddress:{addressLine1:'Market Road',city:'Colombo',province:'Western',postalCode:'00100',country:'Sri Lanka'}};
const user={_id:'new-user',email:'member@example.invalid',resumeBusinessOnboarding:true};
const result={user,accessToken:'access',refreshToken:'refresh'};
beforeEach(()=>{
 jest.clearAllMocks();
 // The repository setup mocks NextResponse.json. Preserve the implementation
 // and use the real Response so headers and object identity are tested.
 (NextResponse.json as jest.Mock).mockImplementation((data, init) => jest.requireActual('next/server').NextResponse.json(data, init));
 (supabaseAuthEnabled as jest.Mock).mockReturnValue(false);
 (authService.login as jest.Mock).mockResolvedValue(result);
 (authService.signup as jest.Mock).mockResolvedValue(result);
 (prisma.emailToken.create as jest.Mock).mockResolvedValue({});
 (sendVerificationEmail as jest.Mock).mockResolvedValue(undefined);
 (bcrypt.hash as jest.Mock).mockResolvedValue('token-hash');
});
describe.each([['login',login],['signin',signin]] as const)('%s contract',(_name,post)=>{
 it('rejects invalid payload before auth',async()=>{
  expect((await post(request({identifier:'',password:''}))).status).toBe(400);
  expect(authService.login).not.toHaveBeenCalled();
  expect(setAuthCookies).not.toHaveBeenCalled();
 });
 it.each([false,true])('preserves cookie lifetime and does not return tokens (rememberMe=%s)',async rememberMe=>{
  const now=Math.floor(Date.now()/1000);
  const response=await post(request({identifier:'member@example.invalid',password:'StrongPassword1',rememberMe}));
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({message:'Login successful',user});
  expect(setAuthCookies).toHaveBeenCalledWith(response,'access','refresh',ACCESS_SECONDS,expect.any(Number));
  const deadline=(setAuthCookies as jest.Mock).mock.calls[0][4];
  expect(deadline).toBeGreaterThanOrEqual(now+(rememberMe?7:1)*DAY_SECONDS);
  expect(deadline).toBeLessThanOrEqual(Math.floor(Date.now()/1000)+(rememberMe?7:1)*DAY_SECONDS);
 });
 it('preserves managed authentication delegation',async()=>{
  (supabaseAuthEnabled as jest.Mock).mockReturnValue(true);
  (prisma.user.findFirst as jest.Mock).mockResolvedValue(null);
  (managedPasswordLogin as jest.Mock).mockResolvedValue({session:'managed'});
  const managed=new Response(null,{status:200});
  (managedSessionResponse as jest.Mock).mockResolvedValue(managed);
  expect(await post(request({identifier:'member@example.invalid',password:'StrongPassword1'}))).toBe(managed);
  expect(managedSessionResponse).toHaveBeenCalledWith({session:'managed'},true,expect.any(Number));
  expect(authService.login).not.toHaveBeenCalled();
 });
 it('returns 401 for rejected credentials',async()=>{
  (authService.login as jest.Mock).mockRejectedValue(new Error('Invalid credentials'));
  expect((await post(request({identifier:'member@example.invalid',password:'bad'}))).status).toBe(401);
  expect(setAuthCookies).not.toHaveBeenCalled();
 });
});
describe.each([['register',register],['signup',signup]] as const)('%s registration contract',(name,post)=>{
 it('rejects invalid input before account creation',async()=>{
  expect((await post(request({password:'short'}))).status).toBe(400);
  expect(authService.signup).not.toHaveBeenCalled();
 });
 it('preserves managed registration contract without legacy cookies',async()=>{
  (supabaseAuthEnabled as jest.Mock).mockReturnValue(true);
  (managedSignupSchema.safeParse as jest.Mock).mockReturnValue({success:true,data:registration});
  const response=await post(request(registration));
  expect(response.status).toBe(201);
  expect(response.headers.get('Cache-Control')).toBe('no-store');
  expect(await response.json()).toEqual({verificationRequired:true,message:'Check your email to verify your account.'});
  expect(startManagedSignup).toHaveBeenCalledWith(registration);
  expect(setAuthCookies).not.toHaveBeenCalled();
 });
 it('preserves legacy payload and cookie contract',async()=>{
  const response=await post(request({...registration,businessName:'Example Kitchen'}));
  expect(response.status).toBe(201);
  expect(await response.json()).toEqual({message:'User registered successfully',user});
  expect(setAuthCookies).toHaveBeenCalledWith(response,'access','refresh');
  if(name==='signup'){
   expect(authService.signup).toHaveBeenCalledWith(expect.objectContaining({businessName:'Example Kitchen'}));
   expect(prisma.emailToken.create).toHaveBeenCalledWith({data:{id:expect.stringMatching(/^verify-[a-f0-9]{64}$/),userId:user._id,tokenHash:'token-hash',type:'verify',expiresAt:expect.any(Date)}});
   expect(sendVerificationEmail).toHaveBeenCalledWith(user.email,expect.stringMatching(/^[a-f0-9]{64}$/),'business');
   const expiry=(prisma.emailToken.create as jest.Mock).mock.calls[0][0].data.expiresAt.getTime();
   expect(expiry-Date.now()).toBeGreaterThan(86390000);
   expect(expiry-Date.now()).toBeLessThanOrEqual(86400000);
  }else{
   expect(prisma.emailToken.create).not.toHaveBeenCalled();
   expect(sendVerificationEmail).not.toHaveBeenCalled();
  }
 });
 it('preserves existing malformed JSON behavior',async()=>{
  expect((await post(malformed())).status).toBe(name==='signup'?400:500);
  expect(authService.signup).not.toHaveBeenCalled();
 });
 it('preserves existing P2002 handling',async()=>{
  (authService.signup as jest.Mock).mockRejectedValue({code:'P2002'});
  expect((await post(request(registration))).status).toBe(name==='signup'?409:500);
  expect(setAuthCookies).not.toHaveBeenCalled();
 });
});
