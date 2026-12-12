import {createHash} from 'node:crypto';
import {z} from 'zod';
import {emailLayout,emailParagraph,emailLink} from '@/lib/services/emailLayout';
import {absoluteUrl} from '@/lib/config/site';
export const supportEmailInput=z.object({enquiryId:z.string().uuid().optional(),recipientId:z.string().min(1).max(100).optional(),submissionId:z.string().uuid(),expectedEmail:z.string().trim().toLowerCase().email().max(254),subject:z.string().trim().min(1).max(200).refine(s=>!/[\r\n]/.test(s),'Subject must be one line'),content:z.string().trim().min(1).max(5000),confirmed:z.literal(true)}).strict().refine(v=>Boolean(v.enquiryId)!==Boolean(v.recipientId),'Choose one recipient');
export function supportEmailTemplate(subject:string,content:string){
 return {subject,text:content+'\n\nFreshPick Support',html:emailLayout({subject,heading:subject,eyebrow:'FRESHPICK SUPPORT',preheader:'A message from the FreshPick team',bodyHtml:emailParagraph(content),footerHtml:emailLink('Contact FreshPick',absoluteUrl('/contact'))})};
}
export function supportEmailKey(senderId:string,submissionId:string){return 'support-email:'+createHash('sha256').update(senderId+':'+submissionId).digest('hex');}
export function supportEmailFingerprint(to:string,subject:string,content:string){return createHash('sha256').update(JSON.stringify([to,subject,content])).digest('hex');}
