import {emailLayout,emailParagraph,emailButton,emailLink,escapeHtml,safeEmailUrl} from './services/emailLayout';
import {z} from 'zod';
import {absoluteUrl} from '@/lib/config/site';
const link=z.string().max(350).refine(v=>v===''||(/^\/(?:discover|eat-drink|makers|places|food-products|food-atlas|guides|stories|blog|experiences|traditions|explore|gifting|live|food-feed|food-map|drops|fresh)(?:\/[a-z0-9-]+)*\/?$/i.test(v)),'Use a FreshPick public content path');
export const newsletterBlockSchema=z.object({heading:z.string().trim().min(1).max(160),body:z.string().trim().max(2000),href:link,label:z.string().trim().max(80),image:z.string().max(300).refine(v=>v===''||/^\/(?:images|uploads)\/[a-z0-9/_.-]+\.(?:webp|png|jpe?g)$/i.test(v)&&!v.includes('..'),'Use an approved FreshPick image path').optional(),imageAlt:z.string().trim().max(150).optional()}).strict();
export const newsletterEditionSchema=z.object({subject:z.string().trim().min(1).max(150).refine(v=>!/[\r\n]/.test(v)),title:z.string().trim().min(1).max(160),preheader:z.string().trim().max(140),intro:z.string().trim().max(3000),blocks:z.array(newsletterBlockSchema).min(1).max(20)}).strict();
export type NewsletterEditionInput=z.infer<typeof newsletterEditionSchema>;
export type NewsletterBlock=z.infer<typeof newsletterBlockSchema>;
export {escapeHtml} from './services/emailLayout';
export function renderNewsletter(edition:NewsletterEditionInput,unsubscribeUrl?:string){
 const bodyHtml=emailParagraph(edition.intro)+edition.blocks.map(b=>'<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0"><tr><td style="border-top:1px solid #E4E4E7;padding:22px 0;"><h2 style="font:700 22px/30px Arial,Helvetica,sans-serif;color:#191C19;margin:0 0 12px;">'+escapeHtml(b.heading)+'</h2>'+(b.image?'<img src="'+safeEmailUrl(absoluteUrl(b.image))+'" alt="'+escapeHtml(b.imageAlt||b.heading)+'" width="540" style="display:block;width:100%;max-width:540px;height:auto;margin-bottom:16px;border-radius:8px;">':'')+emailParagraph(b.body)+(b.href?emailButton(b.label||'Discover more',absoluteUrl(b.href)):'')+'</td></tr></table>').join('');
 return emailLayout({subject:edition.subject,heading:edition.title,preheader:edition.preheader,eyebrow:'THE GOOD FOOD EDIT',bodyHtml,footerHtml:'You requested The Good Food Edit. '+(unsubscribeUrl?emailLink('Unsubscribe',unsubscribeUrl):'Unsubscribe link is personalized when sent.')+' · '+emailLink('Privacy',absoluteUrl('/privacy'))+' · '+emailLink('FreshPick',absoluteUrl('/'))});
}
export function newsletterText(edition:NewsletterEditionInput,unsubscribeUrl:string){return [edition.title,edition.intro,...edition.blocks.flatMap(b=>[b.heading,b.body,b.href?absoluteUrl(b.href):'']), 'Unsubscribe: '+unsubscribeUrl].filter(Boolean).join('\n\n');}
