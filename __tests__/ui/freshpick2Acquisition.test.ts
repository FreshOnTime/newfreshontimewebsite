import {readFileSync} from 'node:fs';
const read=(path:string)=>readFileSync(path,'utf8');

it('keeps guest discovery and merchant acquisition accessible from the homepage',()=>{
 const home=read('app/page.tsx');
 expect(home).toContain('href="/join"');
 expect(home).toContain('href="/discover"');
 expect(home).toContain('<DiscoveryPreferences/>');
 const preferences=read('components/discovery/DiscoveryPreferences.tsx');
 expect(preferences).toContain('action="/discover"');
 expect(preferences).toContain('name="scope"');
 expect(preferences).toContain('name="area"');
 expect(preferences).toContain('No account needed.');
 expect(home).toContain('<StartHere/>');
});
it('keeps the business application private and preserves secure draft submission',()=>{
 const join=read('components/auth/SupplierSignupForm.tsx');
 expect(join).toContain('join-business-type');
 expect(join).toContain('setSpecialties([])');
 expect(join).toContain('Private application preview');
 expect(join).toContain('/api/suppliers/onboarding-draft');
 expect(join).toContain('/api/suppliers/register');
 expect(join).toContain('Submit business for review');
});
it('offers mobile entry points for discovery, nearby food, picks and business setup',()=>{
 const nav=read('components/layout/Navbar.tsx');
 for(const label of ['Discover food','Nearby food','My picks','List your business']) expect(nav).toContain(label);
});
