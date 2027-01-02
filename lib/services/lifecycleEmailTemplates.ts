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
export type BusinessMailDetails = {
  name: string;
  city?: string | null;
  makerTown?: string | null;
  makerPublished?: boolean;
  accountEmail?: string;
};

export function businessStatusEmail(
  status: 'submitted' | 'pending' | 'approved' | 'rejected',
  origin = absoluteUrl(),
  details?: BusinessMailDetails,
) {
  const copy = {
    submitted: ['Application received.', 'We’ll review your business details and email you when we have a decision.', 'Submitted'],
    pending: ['Your application is under review.', 'You can follow the review in your dashboard. We’ll email you when it’s complete.', 'Under review'],
    approved: ['Your business has been approved!', details?.makerPublished
      ? 'Welcome to FreshPick. Open Business Studio to check your profile and update your products, prices and photos.'
      : 'Welcome to FreshPick. Open Business Studio to check your details, add your products and publish your profile.', 'Approved'],
    rejected: ['Your application needs an update.', 'Open your dashboard to read the review feedback and submit your changes.', 'Not approved'],
  } as const;
  const [heading, intro, label] = copy[status];
  const subject = 'FreshPick business application: ' + status;
  const area = details?.makerTown || details?.city;
  const lines = [
    details?.name && 'Business: ' + details.name,
    area && 'Location: ' + area,
    details?.accountEmail && 'Sign-in email: ' + details.accountEmail,
    'Status: ' + label,
  ].filter(Boolean).join('\n');
  const action = status === 'approved' ? 'Open Business Studio' : 'Open your dashboard';
  const url = origin + '/dashboard';
  const support = 'Need help? Email hello@freshpick.lk.';
  return {
    subject,
    html: emailLayout({
      subject, heading, eyebrow: 'FRESHPICK FOR BUSINESS', preheader: intro,
      bodyHtml: emailParagraph(intro) + emailParagraph(lines) + emailButton(action, url)
        + emailNote('Sign in with the account you used to register your business.'),
      footerHtml: support + ' ' + emailLink('Contact FreshPick', origin + '/contact'),
    }),
    text: [heading, intro, lines, action + ': ' + url, support].join('\n\n'),
  };
}
