import {authEmailTemplate} from '@/lib/services/authEmailTemplates';
describe('transactional authentication templates',()=>{
 it.each([['verify','Verify your account','/auth/verify','Verify email address','24 hours'],['reset','Reset your password','/auth/reset-password','Reset password','one hour']] as const)('renders branded %s mail with existing subject and token link',(kind,subject,path,action,expiry)=>{
 const link='https://www.freshpick.lk'+path+'?token=abc123';const result=authEmailTemplate(kind,link);
 expect(result.subject).toBe(subject);expect(result.html).toContain('href="'+link+'"');expect(result.html).toContain(action);expect(result.html).toContain(expiry);expect(result.html).toContain('#A9DB76');expect(result.html).toContain('#191C19');expect(result.html).toContain('role="presentation"');expect(result.text).toContain(link);expect(result.html).not.toMatch(/<script|<img|<form|unsubscribe/i);expect(result.text).toContain('Do not forward or share this link');
 });
 it('escapes dynamic URL attributes without changing plain text',()=>{const link='https://www.freshpick.lk/auth/verify?token=a&other=%22';const result=authEmailTemplate('verify',link);expect(result.html).toContain('token=a&amp;other=%22');expect(result.text).toContain(link);});
 it('rejects unsafe link schemes',()=>{expect(()=>authEmailTemplate('reset','javascript:alert(1)')).toThrow();});
});
