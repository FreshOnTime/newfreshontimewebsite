import {authEmailTemplate} from '@/lib/services/authEmailTemplates';
describe('transactional authentication templates',()=>{
 it.each([['verify','Verify your account','/auth/verify','Verify email address','24 hours'],['businessVerify','Verify your account','/auth/verify','Verify business email','24 hours'],['reset','Reset your password','/auth/reset-password','Reset password','one hour']] as const)('renders branded %s mail with existing subject and token link',(kind,subject,path,action,expiry)=>{
 const link='https://www.freshpick.lk'+path+'?token=abc123';const result=authEmailTemplate(kind,link);
 expect(result.subject).toBe(subject);expect(result.html).toContain('href="'+link+'"');expect(result.html).toContain(action);expect(result.html).toContain(expiry);expect(result.html).toContain('#B9ED93');expect(result.html).toContain('#191C19');expect(result.html).toContain('role="presentation"');expect(result.text).toContain(link);expect(result.html).not.toMatch(/<script|<form|unsubscribe/i);expect(result.text).toContain('Do not forward or share this link');expect(result.html).toContain('<img src="https://www.freshpick.lk/brand/email-logo-light.png" alt="FreshPick"');expect(result.html.match(/<img\b/gi)).toHaveLength(1);expect(result.html).not.toContain('Georgia,serif');expect(result.html).not.toContain('Pick.</span>');
 });
 it('escapes dynamic URL attributes without changing plain text',()=>{const link='https://www.freshpick.lk/auth/verify?token=a&other=%22';const result=authEmailTemplate('verify',link);expect(result.html).toContain('token=a&amp;other=%22');expect(result.text).toContain(link);});
 it('keeps customer and business onboarding links separate from the verification token',()=>{
 const link='https://www.freshpick.lk/auth/verify?token=abc123';
 const member=authEmailTemplate('verify',link),business=authEmailTemplate('businessVerify',link),reset=authEmailTemplate('reset','https://www.freshpick.lk/auth/reset-password?token=abc123');
 expect(member.html).toContain('https://www.freshpick.lk/discover');expect(member.html).toContain('https://www.freshpick.lk/saved');expect(member.html).not.toContain('business-onboarding');
 expect(business.html).toContain('https://www.freshpick.lk/auth/login?redirect=%2Fdashboard%2Fbusiness-onboarding');expect(business.text).toContain('https://www.freshpick.lk/for-businesses');expect(business.html).toContain('not approval of your business listing');expect(business.html).not.toContain('/saved');
 expect(reset.html).not.toContain('business-onboarding');expect(reset.html).not.toContain('/discover');
 });
 it('rejects unsafe link schemes',()=>{expect(()=>authEmailTemplate('reset','javascript:alert(1)')).toThrow();});
});
