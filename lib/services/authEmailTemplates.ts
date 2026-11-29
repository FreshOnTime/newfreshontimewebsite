/**
 * Transactional authentication mail only. Keep the existing subjects and
 * token URLs unchanged: outbox expiry and delivery metrics use these subjects.
 * Table layout and inline styles work without remote images, fonts or scripts.
 */
const escapeHtml=(value:string)=>value.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
const copy={
 verify:{
  subject:'Verify your account',eyebrow:'ACCOUNT VERIFICATION',heading:'Welcome to FreshPick.',intro:'You’re one step away from discovering more of Sri Lanka’s food scene. Confirm your email address to finish setting up your FreshPick account.',
  action:'Verify email address',security:'This verification link is valid for 24 hours. If you did not create a FreshPick account, you can safely ignore this email.',
  preheader:'Confirm your email address to finish setting up your FreshPick account.'
 },
 businessVerify:{
  subject:'Verify your account',eyebrow:'FRESHPICK FOR BUSINESS',heading:'Good food deserves to be found.',intro:'Welcome to FreshPick for Business. Confirm your email address to continue setting up your business profile and introduce your food to people looking for something new.',
  action:'Verify business email',security:'This verification link is valid for 24 hours. If you did not create a FreshPick account, you can safely ignore this email. Verification confirms your email address, not approval of your business listing.',
  preheader:'Verify your email and continue setting up your FreshPick business profile.'
 },
 reset:{
  subject:'Reset your password',eyebrow:'ACCOUNT SECURITY',heading:'A fresh start.',intro:'We received a request to reset your FreshPick password. Use the secure button below to choose a new password and get back to your account.',
  action:'Reset password',security:'This reset link is valid for one hour. If you did not request a reset, ignore this email. Your password will remain unchanged.',
  preheader:'Use your secure password reset link to choose a new password.'
 }
} as const;
const onboarding={
 verify:{heading:'Make FreshPick yours',description:'After verifying your email, sign in to discover food and save your favourites.',links:[{label:'Explore food and local businesses',path:'/discover'},{label:'Discover traditional dishes',path:'/food-atlas'},{label:'Your saved discoveries',path:'/saved'}]},
 businessVerify:{heading:'Your next steps',description:'After verifying your email, sign in to complete your business application. Choose your business type, add your location and offerings, and submit your details for review. Once approved, you can manage and publish your business profile.',links:[{label:'Continue business onboarding',path:'/auth/login?redirect=%2Fdashboard%2Fbusiness-onboarding'},{label:'How FreshPick for Business works',path:'/for-businesses'}]},
} as const;
export function authEmailTemplate(kind:keyof typeof copy,link:string){
 const url=new URL(link);
 if(!['http:','https:'].includes(url.protocol)||url.username||url.password)throw new Error('Invalid authentication URL');
 const c=copy[kind],safe=escapeHtml(link),support=escapeHtml(url.origin+'/contact');
 const next=kind==='reset'?null:onboarding[kind];
 const nextHtml=next?`<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin-top:28px;"><tr><td style="padding:18px 0;border-top:1px solid #DFE3D9;"><h2 style="margin:0 0 10px;font-family:Georgia,'Times New Roman',serif;font-size:23px;font-weight:400;color:#191C19;">${next.heading}</h2><p style="margin:0 0 12px;color:#405046;font-size:14px;line-height:22px;">${next.description}</p>${next.links.map(item=>`<p style="margin:0 0 10px;line-height:22px;"><a href="${escapeHtml(url.origin+item.path)}" style="color:#345B35;font-size:14px;font-weight:700;text-decoration:underline;">${item.label}</a></p>`).join('')}</td></tr></table>`:'';
 const nextText=next?[next.heading,next.description,...next.links.map(item=>item.label+': '+url.origin+item.path)]:[];
 const html=`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${c.subject}</title></head>
<body style="margin:0;padding:0;background:#F8F5EE;font-family:Arial,Helvetica,sans-serif;color:#202E28;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;">${c.preheader}</div>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" bgcolor="#F8F5EE" style="background:#F8F5EE;"><tr><td align="center" style="padding:28px 12px;">
<!--[if mso]><table role="presentation" width="600" align="center"><tr><td><![endif]-->
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:600px;border:1px solid #DFE3D9;border-radius:16px;overflow:hidden;background:#FFFFFF;">
<tr><td bgcolor="#191C19" style="padding:28px 32px;background:#191C19;border-radius:15px 15px 0 0;">
<p style="margin:0;color:#FFFFFF;font-family:Georgia,'Times New Roman',serif;font-size:30px;font-weight:700;letter-spacing:-1px;">Fresh<span style="color:#A9DB76;">Pick</span></p>
<p style="margin:7px 0 0;color:#D8E4D1;font-size:12px;line-height:18px;">Sri Lanka’s food discovery platform</p>
</td></tr>
<tr><td bgcolor="#FFFFFF" style="padding:34px 32px 30px;">
<p style="margin:0 0 12px;color:#526B43;font-size:11px;font-weight:700;letter-spacing:1.5px;line-height:17px;">${c.eyebrow}</p>
<h1 style="margin:0 0 17px;color:#191C19;font-family:Georgia,'Times New Roman',serif;font-size:36px;font-weight:400;line-height:42px;">${c.heading}</h1>
<p style="margin:0 0 26px;color:#405046;font-size:16px;line-height:26px;">${c.intro}</p>
<table role="presentation" cellspacing="0" cellpadding="0" border="0"><tr><td bgcolor="#A9DB76" style="border-radius:8px;background:#A9DB76;"><a href="${safe}" style="display:inline-block;padding:15px 24px;color:#202E28;font-size:15px;line-height:20px;font-weight:700;text-decoration:none;border:1px solid #A9DB76;border-radius:8px;">${c.action}</a></td></tr></table>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin-top:28px;"><tr><td bgcolor="#F0F4EB" style="padding:16px;border-radius:8px;background:#F0F4EB;"><p style="margin:0 0 5px;font-size:13px;font-weight:700;color:#202E28;">For your security</p><p style="margin:0;font-size:13px;line-height:21px;color:#405046;">${c.security} Do not forward or share this link.</p></td></tr></table>
${nextHtml}
<p style="margin:23px 0 6px;font-size:12px;line-height:19px;color:#526057;">If the button doesn’t work, copy this link into your browser:</p><p style="margin:0;font-size:12px;line-height:19px;overflow-wrap:anywhere;word-break:break-all;"><a href="${safe}" style="color:#345B35;text-decoration:underline;">${safe}</a></p>
</td></tr>
<tr><td bgcolor="#F8F5EE" style="padding:22px 32px;border-top:1px solid #DFE3D9;"><p style="margin:0 0 6px;font-size:13px;font-weight:700;color:#202E28;">FreshPick · Sri Lanka</p><p style="margin:0;font-size:12px;line-height:20px;color:#526057;">This is an account-related message, not a newsletter. Need help? <a href="${support}" style="color:#345B35;">Contact FreshPick</a>.</p></td></tr>
</table><!--[if mso]></td></tr></table><![endif]-->
</td></tr></table></body></html>`;
 const text=[c.heading,c.intro,c.action+': '+link,c.security,'Do not forward or share this link.',...nextText,'Need help? '+url.origin+'/contact','FreshPick — Sri Lanka'].join('\n\n');
 return {subject:c.subject,html,text};
}
