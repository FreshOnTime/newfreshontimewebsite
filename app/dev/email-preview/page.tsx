import {notFound} from 'next/navigation';
import {authEmailTemplate} from '@/lib/services/authEmailTemplates';
import {newsletterConfirmationEmail,newsletterWelcomeEmail,passwordChangedEmail,businessStatusEmail} from '@/lib/services/lifecycleEmailTemplates';
import {renderNewsletter} from '@/lib/newsletterEditorial';
export const dynamic='force-dynamic';
export const metadata={robots:{index:false,follow:false}};
export default function EmailPreview(){
 if(process.env.NODE_ENV!=='development')notFound();
 const base='https://example.invalid',unsub=base+'/newsletter/unsubscribe?token=PREVIEW_ONLY';
 const items=[['Customer verification',authEmailTemplate('verify',base+'/auth/verify?token=PREVIEW_ONLY').html],['Business verification',authEmailTemplate('businessVerify',base+'/auth/verify?token=PREVIEW_ONLY').html],['Password recovery',authEmailTemplate('reset',base+'/auth/reset-password?token=PREVIEW_ONLY').html],['Newsletter confirmation',newsletterConfirmationEmail(base+'/newsletter/confirm?token=PREVIEW_ONLY').html],['Newsletter welcome',newsletterWelcomeEmail(unsub,true,base).html],['Legacy invitation',newsletterWelcomeEmail(unsub,false,base).html],['Password changed',passwordChangedEmail(base).html],...(['submitted','pending','approved','rejected'] as const).map(status=>['Business '+status,businessStatusEmail(status,base,{name:'Cinnamon Kitchen',city:'Kandy',accountEmail:'owner@example.com'}).html]),['Weekly edition',renderNewsletter({subject:'The Good Food Edit',title:'A little more to discover.',preheader:'Local food stories',intro:'Discover something delicious this week.',blocks:[{heading:'A taste of Sri Lanka',body:'Explore regional food traditions.',href:'',label:''}]},unsub)]];
 return <div className="min-h-screen bg-fp-charcoal p-6 text-white"><h1 className="text-3xl font-semibold">FreshPick email previews</h1><p className="my-4 text-fp-leaf">Development only · sample data · no delivery</p>{items.map(([label,html])=><section key={label} className="my-8"><h2 className="mb-3 text-xl">{label}</h2><div className="flex flex-wrap gap-4">{[600,360].map(width=><iframe key={width} title={label+' '+width+'px'} sandbox="" srcDoc={html} width={width} height={780} className="max-w-full rounded bg-white"/>)}</div></section>)}</div>;
}
