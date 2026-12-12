import {emailLayout,emailParagraph,emailButton,emailLink,emailNote} from './emailLayout';
/**
 * Transactional authentication mail only. Keep the existing subjects and
 * token URLs unchanged: outbox expiry and delivery metrics use these subjects.
 * Table layout and inline styles work without remote images, fonts or scripts.
 */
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
 const url=new URL(link),c=copy[kind],next=kind==='reset'?null:onboarding[kind];
 const nextHtml=next?emailNote(next.heading+' — '+next.description)+next.links.map(item=>'<p>'+emailLink(item.label,url.origin+item.path)+'</p>').join(''):'';
 const nextText=next?[next.heading,next.description,...next.links.map(item=>item.label+': '+url.origin+item.path)]:[];
 const html=emailLayout({...c,bodyHtml:emailParagraph(c.intro)+emailButton(c.action,link)+emailNote(c.security+' Do not forward or share this link.')+nextHtml+emailParagraph('If the button doesn’t work, copy this link into your browser:')+'<p style="word-break:break-all;font-size:12px;">'+emailLink(link,link)+'</p>',footerHtml:'This is an account-related message, not a newsletter. Need help? '+emailLink('Contact FreshPick',url.origin+'/contact')+'.'});
 return {subject:c.subject,html,text:[c.heading,c.intro,c.action+': '+link,c.security,'Do not forward or share this link.',...nextText,'Need help? '+url.origin+'/contact','FreshPick — Sri Lanka'].join('\n\n')};
}
