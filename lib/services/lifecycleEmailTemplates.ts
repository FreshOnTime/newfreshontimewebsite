import {emailLayout,emailParagraph,emailButton,emailLink,emailNote} from './emailLayout';
import {absoluteUrl} from '@/lib/config/site';
export function newsletterConfirmationEmail(link:string){
 const subject='Confirm your FreshPick newsletter subscription',heading='Confirm your subscription',intro='Get The Good Food Edit each week with local makers, places to eat and seasonal guides from Sri Lanka.',note='This link is valid for 24 hours. If you did not request this, ignore this email.';
 return {subject,html:emailLayout({subject,heading,eyebrow:'THE GOOD FOOD EDIT',preheader:intro,bodyHtml:emailParagraph(intro)+emailButton('Confirm subscription',link)+emailNote(note)+emailParagraph('If the button doesn’t work, copy the link below into your browser.')+'<p style="word-break:break-all;">'+emailLink(link,link)+'</p>',footerHtml:'No subscription is activated until you confirm. '+emailLink('Privacy',absoluteUrl('/privacy'))}),text:[heading,intro,'Confirm subscription: '+link,note].join('\n\n')};
}
export function newsletterWelcomeEmail(unsubscribeUrl:string,confirmed:boolean,origin=absoluteUrl()){
 const subject=confirmed?'Welcome to The Good Food Edit':'Welcome to FreshPick',heading=confirmed?'You’re on the list.':'One step left to subscribe',intro=confirmed?'You’ve confirmed your subscription. Discover Sri Lanka’s food scene through local stories, hidden gems and seasonal guides.':'Your request has been saved. You are not subscribed to weekly editions until you confirm your email on the newsletter page.';
 const action=confirmed?'Explore FreshPick':'Confirm newsletter subscription',url=origin+(confirmed?'/discover':'/newsletter');
 return {subject,html:emailLayout({subject,heading,eyebrow:'THE GOOD FOOD EDIT',preheader:intro,bodyHtml:emailParagraph(intro)+emailButton(action,url),footerHtml:emailLink('Unsubscribe',unsubscribeUrl)+' · '+emailLink('Privacy',origin+'/privacy')}),text:[heading,intro,action+': '+url,'Unsubscribe: '+unsubscribeUrl].join('\n\n')};
}
export function passwordChangedEmail(origin=absoluteUrl()){
 const subject='Your FreshPick password has changed',heading='Your password was changed.',intro='If you made this change, you’re all set. If you didn’t, contact FreshPick immediately.';
 return {subject,html:emailLayout({subject,heading,eyebrow:'ACCOUNT SECURITY',preheader:intro,bodyHtml:emailParagraph(intro)+emailButton('Contact support',origin+'/contact')+emailNote('Never share your password or recovery links.'),footerHtml:'This is an account security notification.'}),text:[heading,intro,'Contact support: '+origin+'/contact'].join('\n\n')};
}
export function businessStatusEmail(status:'submitted'|'pending'|'approved'|'rejected',origin=absoluteUrl()){
 const copy={submitted:['Application received.','Your business application is awaiting review.'],pending:['Your application is under review.','We’ll email you when the review is complete. You can check your application in your dashboard.'],approved:['Your business is approved.','Open Business Studio to manage and publish your profile.'],rejected:['An update on your application.','Your application was not approved at this time. Visit your dashboard or contact FreshPick for next steps.']} as const;
 const [heading,intro]=copy[status],subject='FreshPick business application: '+status;
 return {subject,html:emailLayout({subject,heading,eyebrow:'FRESHPICK FOR BUSINESS',preheader:intro,bodyHtml:emailParagraph(intro)+emailButton('Open your dashboard',origin+'/dashboard'),footerHtml:'This is a business account notification. '+emailLink('Contact FreshPick',origin+'/contact')}),text:[heading,intro,'Dashboard: '+origin+'/dashboard','Contact: '+origin+'/contact'].join('\n\n')};
}
