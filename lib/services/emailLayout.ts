// Only pass internally generated HTML into the body and footer slots.
// Email clients do not support CSS variables. These match the tokens in app/globals.css, and a test checks that they stay equal.
export const emailColors={charcoal:'#191C19',black:'#191C19',lime:'#B9ED93',white:'#FFFFFF'} as const;
export const escapeHtml=(v:string)=>v.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
export function safeEmailUrl(v:string){const u=new URL(v);if(!['http:','https:'].includes(u.protocol)||u.username||u.password)throw Error('Invalid email URL');return escapeHtml(v);}
function shell(subject:string,eyebrow:string,heading:string,preheader:string,body:string,footer:string) {
  return `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light"><title>${subject}</title>
<style>@media only screen and (max-width:480px){.pad{padding:22px 18px!important}h1{font-size:25px!important;line-height:31px!important}}</style>
</head>
<body style="margin:0;background:#F4F6F1;color:${emailColors.black};font-family:Arial,Helvetica,sans-serif;">
<div style="display:none;max-height:0;overflow:hidden;mso-hide:all;">${preheader}</div>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" bgcolor="#F4F6F1">
<tr><td align="center" style="padding:24px 10px;">
<!--[if mso]><table role="presentation" width="600" align="center"><tr><td><![endif]-->
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" bgcolor="${emailColors.white}" style="max-width:600px;table-layout:fixed;border:1px solid #E4E4E7;border-radius:18px;overflow-wrap:anywhere;word-break:break-word;">
<tr><td class="pad" style="padding:24px 32px;">
<img src="https://www.freshpick.lk/brand/email-logo-light.png" alt="FreshPick" width="134" height="45" style="display:block;border:0;width:134px;height:45px;color:#191C19;font:700 20px Arial,sans-serif;">
</td></tr>
<tr><td class="pad" bgcolor="${emailColors.charcoal}" style="padding:28px 32px;">
<p style="margin:0 0 10px;font:700 11px/17px Arial,sans-serif;letter-spacing:1.5px;color:${emailColors.lime};">${eyebrow}</p>
<h1 style="margin:0;color:#FFFFFF;font:700 30px/37px Arial,Helvetica,sans-serif;">${heading}</h1>
</td></tr>
<tr><td class="pad" bgcolor="#FFFFFF" style="padding:30px 32px 12px;">${body}</td></tr>
<tr><td class="pad" bgcolor="#F4F6F1" style="padding:20px 32px;border-top:1px solid #E4E4E7;color:#52525B;font:13px/21px Arial,sans-serif;">
<strong>FreshPick · Sri Lanka</strong><br>${footer}</td></tr>
</table><!--[if mso]></td></tr></table><![endif]-->
</td></tr></table></body></html>`;
}
function button(label:string,url:string){return '<table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 24px;"><tr><td bgcolor="'+emailColors.lime+'" style="background:'+emailColors.lime+';border-radius:8px;"><a href="'+url+'" style="display:inline-block;padding:14px 18px;border:1px solid '+emailColors.lime+';border-radius:8px;color:'+emailColors.black+';font:700 15px/20px Arial,sans-serif;text-decoration:none;">'+label+'</a></td></tr></table>';}
export const emailButton=(label:string,url:string)=>button(escapeHtml(label),safeEmailUrl(url));
export const emailLink=(label:string,url:string)=>'<a href="'+safeEmailUrl(url)+'" style="color:#315B29;font-weight:700;text-decoration:underline;">'+escapeHtml(label)+'</a>';
export const emailParagraph=(v:string)=>'<p style="margin:0 0 20px;color:#52525B;font:16px/26px Arial,Helvetica,sans-serif;">'+escapeHtml(v).replace(/\n/g,'<br>')+'</p>';
export const emailNote=(v:string)=>'<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin-bottom:24px;"><tr><td bgcolor="#F4F6F1" style="padding:16px;border:1px solid #E4E4E7;border-radius:8px;color:#52525B;font:13px/21px Arial,sans-serif;">'+escapeHtml(v)+'</td></tr></table>';
export function emailLayout(v:{subject:string;eyebrow:string;heading:string;preheader:string;bodyHtml:string;footerHtml:string}){return shell(escapeHtml(v.subject),escapeHtml(v.eyebrow),escapeHtml(v.heading),escapeHtml(v.preheader),v.bodyHtml,v.footerHtml);}

// Plain-text fields are escaped here, including owner and supplier input.
export function notificationEmail(subject:string, heading:string, message:string, action?:{label:string;url:string}) {
  return emailLayout({
    subject, heading, eyebrow:'FRESHPICK', preheader:heading,
    bodyHtml:emailParagraph(message)+(action ? emailButton(action.label,action.url) : ''),
    footerHtml:'This message relates to your activity on FreshPick.',
  });
}
