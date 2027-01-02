import { sendTransactional, transactionalKey } from './transactionalSender';
import {expiredAuthEmailWhere,isExpiredAuthEmail} from '@/lib/emailQueueHealth';
import {newsletterSenderConfigured,sendNewsletterEmail} from '@/lib/newsletterSender';
import {absoluteUrl} from '@/lib/config/site';
import {unsubscribeToken} from '@/lib/newsletterTokens';
import { randomUUID } from 'crypto';
import prisma from '@/lib/prisma';
import sendgrid from '@sendgrid/mail';
async function stillEligible(row: { dedupeKey: string | null; recipient: string; subject: string }) {
  const [kind, reference, versionOrUser, reviewUser] = (row.dedupeKey || '').split(':');
  if (row.subject === 'Verify your account') {
    if (kind !== 'verification' || !reference) return false;
    const token = await prisma.emailToken.findFirst({
      where: { id: reference, type: 'verify', expiresAt: { gt: new Date() },
        user: { email: row.recipient, isEmailVerified: false, isBanned: false, supabaseAuthId: null } },
      select: { id: true },
    });
    return Boolean(token);
  }
  if (kind !== 'business-review' && kind !== 'business-submitted') return true;
  const businessId = reference;
  const id = kind === 'business-review' ? reviewUser : versionOrUser;
  if (!id || !businessId) return false;
  const user = await prisma.user.findFirst({
    where: { id, email: row.recipient, supplierId: businessId, isEmailVerified: true, isBanned: false },
    select: { supplier: { select: { applicationStatus: true, reviewVersion: true } } },
  });
  const current = user?.supplier;
  if (!current) return false;
  if (kind === 'business-submitted') return current.applicationStatus === 'pending';
  const expected = row.subject === 'FreshPick business application: submitted'
    ? 'pending' : row.subject.replace('FreshPick business application: ', '');
  return current.reviewVersion === Number(versionOrUser) && current.applicationStatus === expected;
}

function providerFailure(error: unknown) {
  const code = (error as { code?: unknown })?.code;
  const reason = code === 401 ? 'check API credentials' : code === 403 ? 'check sender verification and permissions'
    : code === 429 ? 'rate limited' : 'check provider activity';
  return typeof code === 'number' && code >= 400 && code <= 599
    ? 'Delivery HTTP ' + code + ': ' + reason : 'Delivery failed; inspect provider activity using the message time.';
}
/** At-least-once delivery: a provider success followed by a DB failure can resend. */
export async function processEmailOutbox(limit = 2, onlyId?:string) {
  const now = new Date();
  // Expired authentication links cannot become useful again, even if the mail
  // provider is temporarily unavailable. Do not touch a live worker lease.
  if(!onlyId)await prisma.emailOutbox.updateMany({where:expiredAuthEmailWhere(now),data:{status:'failed',claimToken:null,leaseUntil:null,lastError:'Authentication link expired before delivery.',html:'',text:null}});
  const from=process.env.SENDGRID_FROM_EMAIL,apiKey=process.env.SENDGRID_API_KEY;
  const newsletterReady=newsletterSenderConfigured();
  const resendKey = transactionalKey();
  if ((!apiKey || !from) && !newsletterReady && !resendKey) throw new Error('Email provider is not configured');
  if(apiKey&&from){sendgrid.setApiKey(apiKey);sendgrid.setTimeout(8000);}
  const eligibility = { OR: [{ status: 'pending', nextAttemptAt: { lte: now } }, { status: 'processing', leaseUntil: { lt: now } }], attempts: { lt: 6 } };
  // Missing provider credentials must not consume another provider's retry budget.
  const providerFilter=(apiKey&&from)||resendKey?(newsletterReady?{}:{AND:[{OR:[{dedupeKey:null},{NOT:{dedupeKey:{startsWith:'newsletter-confirmed-welcome:'}}}]}]}):{dedupeKey:{startsWith:'newsletter-confirmed-welcome:'}};
  const rows = await prisma.emailOutbox.findMany({ where: {...eligibility,...providerFilter,...(onlyId?{id:onlyId}:{})}, orderBy: { createdAt: 'asc' }, take: Math.min(Math.max(limit,1),2) });
  let sent = 0, failed = 0;
  const deadline = Date.now()+20_000;
  for (const row of rows) {
    if(Date.now()>=deadline) break;
    const claimToken = randomUUID();
    const claim = await prisma.emailOutbox.updateMany({ where: { id: row.id, ...eligibility }, data: { status: 'processing', claimToken, leaseUntil: new Date(Date.now()+5*60_000), attempts: { increment: 1 } } });
    if (!claim.count) continue;
    try {
      if (isExpiredAuthEmail(row.subject,row.createdAt,new Date())) {
        await prisma.emailOutbox.updateMany({where:{id:row.id,claimToken,status:'processing'},data:{status:'failed',claimToken:null,leaseUntil:null,lastError:'Authentication link expired before delivery.',html:'',text:null}});failed++;continue;
      }
      // Hold old support replies and invitations for manual review when a
      // stalled worker restarts. Never replay them weeks after the request.
      const stale = (row.dedupeKey?.startsWith('support-email:') || row.dedupeKey?.startsWith('newsletter-welcome:'))
        && Date.now() - new Date(row.createdAt).getTime() >= 86400_000;
      if (stale) {
        await prisma.emailOutbox.updateMany({ where: { id: row.id, claimToken, status: 'processing' },
          data: { status: 'failed', claimToken: null, leaseUntil: null, lastError: 'Delivery window expired. Review before resending.' } });
        failed++;
        continue;
      }
      if (!await stillEligible(row)) {
        await prisma.emailOutbox.updateMany({ where: { id: row.id, claimToken, status: 'processing' },
          data: { status: 'failed', claimToken: null, leaseUntil: null, lastError: 'Recipient or link no longer eligible.', html: '', text: null } });
        failed++;
        continue;
      }
      const confirmedWelcome=row.dedupeKey?.startsWith('newsletter-confirmed-welcome:');
      if (confirmedWelcome || row.dedupeKey?.startsWith('newsletter-welcome:')) {
        const [,id,version] = row.dedupeKey!.split(':');
        const subscriber = await prisma.subscriber.findUnique({ where: { id } });
        if (!subscriber?.isActive || subscriber.unsubscribeVersion !== Number(version) || (confirmedWelcome&&(!subscriber.newsletterConfirmedAt||subscriber.email!==row.recipient)) || (!confirmedWelcome&&Boolean(subscriber.newsletterConfirmedAt))) {
          await prisma.emailOutbox.updateMany({where:{id:row.id,claimToken,status:'processing'},data:{status:'sent',sentAt:new Date(),claimToken:null,leaseUntil:null,html:'',text:null}});
          continue;
        }
      }
      if(row.dedupeKey?.startsWith('discovery-digest:')){
        const [,userId,consent]=row.dedupeKey.split(':');
        const user=await prisma.user.findUnique({where:{id:userId},select:{email:true,isEmailVerified:true,isBanned:true,discoveryNotificationPreference:{select:{digestSince:true}}}});
        if(!user||user.isBanned||!user.isEmailVerified||user.email!==row.recipient||user.discoveryNotificationPreference?.digestSince?.toISOString()!==decodeURIComponent(consent)){
          await prisma.emailOutbox.updateMany({where:{id:row.id,claimToken,status:'processing'},data:{status:'sent',sentAt:new Date(),claimToken:null,leaseUntil:null,html:'',text:null}});continue;
        }
      }
      if(confirmedWelcome){
        if(Date.now()-new Date(row.createdAt).getTime()>=23*3600_000){
          await prisma.emailOutbox.updateMany({where:{id:row.id,claimToken,status:'processing'},data:{status:'failed',claimToken:null,leaseUntil:null,lastError:'Welcome delivery window expired; reconcile provider activity.',html:'',text:null}});failed++;continue;
        }
        const [,id,version]=row.dedupeKey!.split(':');
        const oneClick=absoluteUrl('/api/newsletter/one-click?token='+encodeURIComponent(unsubscribeToken(id,Number(version))));
        await sendNewsletterEmail({to:row.recipient,subject:row.subject,html:row.html,text:row.text||'',key:row.dedupeKey!,headers:{'List-Unsubscribe':'<'+oneClick+'>','List-Unsubscribe-Post':'List-Unsubscribe=One-Click'}});
      } else if (resendKey) {
        await sendTransactional(row, resendKey);
      } else {
        if(!apiKey||!from)throw new Error('Authentication provider is not configured');
        await sendgrid.send({to:row.recipient,from,subject:row.subject,html:row.html,...(row.text?{text:row.text}:{})});
      }
      await prisma.emailOutbox.updateMany({ where: { id: row.id, claimToken, status: 'processing' }, data: { status: 'sent', sentAt: new Date(), leaseUntil: null, claimToken: null, lastError: null, html: '', text: null } });
      sent++;
    } catch (error) {
      const reason = providerFailure(error);
      console.error('Outbox delivery failed', reason);
      const attempts = row.attempts+1;
      await prisma.emailOutbox.updateMany({ where: { id: row.id, claimToken, status: 'processing' }, data: { status: attempts >= 6 ? 'failed' : 'pending', nextAttemptAt: new Date(Date.now()+Math.min(3600,60*2**attempts)*1000), leaseUntil: null, claimToken: null, lastError: reason } });
      failed++;
    }
  }
  if(onlyId)return {sent,failed};
  // Recover workers that stopped during their final attempt, and remove old PII.
  await prisma.emailOutbox.updateMany({ where: { status: 'processing', attempts: { gte: 6 }, leaseUntil: { lt: now } }, data: { status: 'failed', claimToken: null, leaseUntil: null, lastError: 'Worker lease expired after final attempt.' } });
  await prisma.emailOutbox.deleteMany({ where: { status: { in: ['sent','failed'] }, createdAt: { lt: new Date(Date.now()-30*86400_000) } } });
  return { sent, failed };
}
