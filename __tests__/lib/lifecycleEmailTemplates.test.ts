import { readFileSync } from 'node:fs';
import {newsletterConfirmationEmail,newsletterWelcomeEmail,passwordChangedEmail,businessStatusEmail} from '@/lib/services/lifecycleEmailTemplates';
const base='https://example.invalid',link=base+'/newsletter/confirm?token=a&b=c',unsub=base+'/newsletter/unsubscribe?token=a';
it('renders brand colors, escapes URLs and preserves plain text',()=>{const mail=newsletterConfirmationEmail(link);for(const color of ['#191C19','#B9ED93','#FFFFFF','#F4F6F1'])expect(mail.html).toContain(color);expect(mail.html).toContain('token=a&amp;b=c');expect(mail.text).toContain(link);expect(mail.html).toContain('24 hours');expect(mail.html).toContain('https://www.freshpick.lk/brand/email-logo-light.png');expect(mail.html).not.toContain('Georgia,serif');});
it('rejects unsafe URLs',()=>{expect(()=>newsletterConfirmationEmail('javascript:alert(1)')).toThrow();expect(()=>newsletterWelcomeEmail('https://user:secret@example.invalid',true,base)).toThrow();});
it('distinguishes unconfirmed and confirmed subscriptions',()=>{const legacy=newsletterWelcomeEmail(unsub,false,base),confirmed=newsletterWelcomeEmail(unsub,true,base);expect(legacy.html).toContain('not subscribed');expect(confirmed.html).toContain('confirmed your subscription');for(const mail of [legacy,confirmed]){expect(mail.html).toContain(unsub);expect(mail.text).toContain(unsub);}});
it('keeps security and business notifications transactional',()=>{for(const mail of [passwordChangedEmail(base),businessStatusEmail('approved',base),businessStatusEmail('submitted',base)]){expect(mail.html).toContain('role="presentation"');expect(mail.html).not.toMatch(/unsubscribe|token=/i);expect(mail.text).toContain(base);}});

it.each(['submitted','pending','approved','rejected'] as const)('brands and escapes the %s business message', status => {
  const mail = businessStatusEmail(status, base, {
    name: 'Bread & <Buns>', makerTown: 'Kandy', accountEmail: 'owner@example.invalid',
  });
  expect(mail.html).toContain('Bread &amp; &lt;Buns&gt;');
  expect(mail.html).toContain('https://www.freshpick.lk/brand/email-logo-light.png');
  expect(mail.html).toContain('#B9ED93');
  for (const value of ['Kandy','owner@example.invalid','hello@freshpick.lk',base + '/dashboard']) {
    expect(mail.html).toContain(value);
    expect(mail.text).toContain(value);
  }
  if (status === 'approved') {
    expect(mail.html).toContain('Open Business Studio');
    expect(mail.text).toContain('Status: Approved');
  }
});

it('preserves managed authentication routes in the branded hosted templates', () => {
  for (const name of ['confirm-signup', 'reset-password', 'password-changed']) {
    const html = readFileSync('supabase/email-templates/' + name + '.html', 'utf8');
    expect(html).toContain('https://www.freshpick.lk/brand/email-logo-light.png');
    expect(html).toContain('#B9ED93');
    if (name !== 'password-changed') {
      expect(html).toContain('{{ .SiteURL }}/auth/' + (name === 'confirm-signup' ? 'verify' : 'reset-password') + '?token_hash={{ .TokenHash }}');
    }
  }
});
