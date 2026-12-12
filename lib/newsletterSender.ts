// Separate provider credential; never use or modify authentication SMTP.
export function newsletterSenderConfigured(){return Boolean(process.env.NEWSLETTER_RESEND_API_KEY&&process.env.NEWSLETTER_FROM_EMAIL&&/^[^\s<>@]+@freshpick\.lk$/i.test(process.env.NEWSLETTER_FROM_EMAIL));}
export async function sendNewsletterEmail(input:{to:string;subject:string;html:string;text:string;key:string;headers?:Record<string,string>}){
 if(!newsletterSenderConfigured())throw Error('Newsletter sender not configured');
 const response=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+process.env.NEWSLETTER_RESEND_API_KEY,'Content-Type':'application/json','Idempotency-Key':input.key},body:JSON.stringify({from:'FreshPick <'+process.env.NEWSLETTER_FROM_EMAIL+'>',to:[input.to],subject:input.subject,html:input.html,text:input.text,headers:input.headers}),signal:AbortSignal.timeout(8000),cache:'no-store'});
 if(!response.ok)throw Error('Newsletter provider did not confirm acceptance');
 const data=await response.json();if(typeof data.id!=='string'||!data.id)throw Error('Missing provider message ID');return data.id as string;
}
