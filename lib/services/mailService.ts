import {verificationId} from './verificationLink';
import {notificationEmail} from './emailLayout';
import prisma from '@/lib/prisma';
import {authEmailTemplate} from './authEmailTemplates';
import {processEmailOutbox} from './emailOutboxService';
import type { Prisma } from '@prisma/client';

export function frontendUrl() {
  const raw = process.env.FRONTEND_URL || (process.env.NODE_ENV === 'production' ? '' : 'http://localhost:3000');
  const url = new URL(raw);
  if (!['http:', 'https:'].includes(url.protocol) || (process.env.NODE_ENV === 'production' && url.protocol !== 'https:')) throw new Error('FRONTEND_URL must be an HTTPS site URL');
  return url.origin;
}
/** Persist before the request ends; the scheduled worker sends and retries. */
export async function sendEmail(to: string, subject: string, html: string, text?: string, options?: { tx?: Prisma.TransactionClient; dedupeKey?: string }) {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to) || to.length > 254) throw new Error('Invalid email recipient');
  const db = options?.tx || prisma;
  const data = { recipient: to, subject: subject.slice(0,200), html, text, dedupeKey: options?.dedupeKey };
  if (options?.dedupeKey) return db.emailOutbox.upsert({ where: { dedupeKey: options.dedupeKey }, create: data, update: {} });
  return db.emailOutbox.create({ data });
}
async function attemptAuthDelivery(id:string){try{await processEmailOutbox(1,id);}catch{console.error('Authentication email remains queued; delivery provider unavailable.');}}
export async function sendVerificationEmail(email: string, token: string, audience: 'member' | 'business' = 'member') {
  const link = `${frontendUrl()}/auth/verify?token=${encodeURIComponent(token)}`;
  const template=authEmailTemplate(audience==='business'?'businessVerify':'verify',link);
  const queued=await sendEmail(email,template.subject,template.html,template.text,{dedupeKey:'verification:'+verificationId(token)});
  await attemptAuthDelivery(queued.id);return queued;
}
export async function sendPasswordResetEmail(email: string, token: string) {
  const link = `${frontendUrl()}/auth/reset-password?token=${encodeURIComponent(token)}`;
  const template=authEmailTemplate('reset',link);
  const queued=await sendEmail(email,template.subject,template.html,template.text);
  await attemptAuthDelivery(queued.id);return queued;
}
export async function sendOrderEmail(to: string, order: { _id?: string; total?: number }, tx?: Prisma.TransactionClient) {
  const subject = `Order Confirmation #${order._id}`;
  const message = [`Thank you for order #${order._id}.`, order.total != null ? `Total: ${order.total}` : ''].filter(Boolean).join('\n');
  return sendEmail(to, subject, notificationEmail(subject, 'Order received', message), message, { tx, dedupeKey: `order-confirmation:${order._id}` });
}
