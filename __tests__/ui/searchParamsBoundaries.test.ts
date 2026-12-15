import {readFileSync} from 'node:fs';
const read=(path:string)=>readFileSync(path,'utf8');
it('keeps search-param client hooks below explicit page boundaries without a root loading file',()=>{
 for(const [path,name] of [['app/auth/phone/page.tsx','PhoneAuthPage'],['app/auth/verify/page.tsx','VerifyPage'],['app/auth/reset-password/page.tsx','ResetPasswordPage'],['app/contact/page.tsx','ContactPage'],['app/checkout/page.tsx','CheckoutPage']]){
  const source=read(path);expect(source).toContain('function '+name+'Content()');expect(source).toContain('<'+name+'Content />');expect(source).toMatch(/<Suspense fallback=/);
 }
 expect(read('app/layout.tsx')).toContain('<Suspense fallback={null}><GoogleAnalytics');
 expect(read('app/admin/layout.tsx')).toContain('<Suspense fallback=');
});
