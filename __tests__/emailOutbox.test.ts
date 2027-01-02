const mockDb={emailOutbox:{findMany:jest.fn(),updateMany:jest.fn(),deleteMany:jest.fn()},subscriber:{findUnique:jest.fn()}},mockSend=jest.fn(),mockNewsletterSend=jest.fn();
jest.mock('@/lib/newsletterSender',()=>({newsletterSenderConfigured:()=>Boolean(process.env.NEWSLETTER_RESEND_API_KEY),sendNewsletterEmail:(...args:unknown[])=>mockNewsletterSend(...args)}));
jest.mock('@/lib/newsletterTokens',()=>({unsubscribeToken:()=> 'signed-test-token'}));
jest.mock('@/lib/prisma',()=>({__esModule:true,default:mockDb}));
jest.mock('@sendgrid/mail',()=>({__esModule:true,default:{setApiKey:jest.fn(),setTimeout:jest.fn(),send:(...args:unknown[])=>mockSend(...args)}}));
import { processEmailOutbox } from '@/lib/services/emailOutboxService';
beforeEach(()=>{jest.clearAllMocks();process.env.SENDGRID_API_KEY='test-provider-key';process.env.SENDGRID_FROM_EMAIL='test@example.com';mockDb.emailOutbox.findMany.mockResolvedValue([{id:'email',recipient:'customer@example.com',subject:'Confirmation',html:'content',attempts:0}]);mockDb.emailOutbox.updateMany.mockResolvedValue({count:1});mockSend.mockResolvedValue(undefined);});
afterEach(()=>{delete process.env.SENDGRID_API_KEY;delete process.env.SENDGRID_FROM_EMAIL;delete process.env.NEWSLETTER_RESEND_API_KEY;});
it('sends only after an atomic worker claim and clears delivered message content',async()=>{expect(await processEmailOutbox()).toEqual({sent:1,failed:0});expect(mockSend).toHaveBeenCalledTimes(1);expect(mockDb.emailOutbox.updateMany).toHaveBeenCalledWith(expect.objectContaining({data:expect.objectContaining({status:'sent',html:'',text:null})}));});
it('never sends a row claimed by another worker',async()=>{mockDb.emailOutbox.updateMany.mockResolvedValue({count:0});await processEmailOutbox();expect(mockSend).not.toHaveBeenCalled();});
it('retains failed delivery for exponential retry without logging message bodies',async()=>{mockSend.mockRejectedValue(new Error('provider failure'));expect(await processEmailOutbox()).toEqual({sent:0,failed:1});expect(mockDb.emailOutbox.updateMany).toHaveBeenCalledWith(expect.objectContaining({data:expect.objectContaining({status:'pending',claimToken:null,nextAttemptAt:expect.any(Date)})}));});
it('cleans expired authentication links without sending even when provider credentials are absent',async()=>{delete process.env.SENDGRID_API_KEY;await expect(processEmailOutbox()).rejects.toThrow('not configured');expect(mockDb.emailOutbox.updateMany).toHaveBeenCalledWith(expect.objectContaining({where:expect.objectContaining({AND:expect.any(Array)}),data:expect.objectContaining({status:'failed',html:'',text:null})}));expect(mockSend).not.toHaveBeenCalled();expect(mockNewsletterSend).not.toHaveBeenCalled();});
it('fails visibly when provider credentials are absent',async()=>{delete process.env.SENDGRID_API_KEY;await expect(processEmailOutbox()).rejects.toThrow('not configured');expect(mockDb.emailOutbox.findMany).not.toHaveBeenCalled();});
it('suppresses queued newsletters after unsubscribe',async()=>{mockDb.emailOutbox.findMany.mockResolvedValue([{id:'email',dedupeKey:'newsletter-welcome:subscriber:0',attempts:0}]);mockDb.subscriber.findUnique.mockResolvedValue({isActive:false,unsubscribeVersion:0});await processEmailOutbox();expect(mockSend).not.toHaveBeenCalled();});

it('targets only the new authentication email when invoked from a request',async()=>{await processEmailOutbox(1,'email');expect(mockDb.emailOutbox.findMany).toHaveBeenCalledWith(expect.objectContaining({where:expect.objectContaining({id:'email'}),take:1}));expect(mockDb.emailOutbox.deleteMany).not.toHaveBeenCalled();});
it('does not send an expired password-reset link',async()=>{mockDb.emailOutbox.findMany.mockResolvedValue([{id:'email',subject:'Reset your password',createdAt:new Date(Date.now()-3600_001),attempts:0}]);await processEmailOutbox(1,'email');expect(mockSend).not.toHaveBeenCalled();expect(mockDb.emailOutbox.updateMany).toHaveBeenCalledWith(expect.objectContaining({data:expect.objectContaining({status:'failed',html:'',text:null})}));});

function confirmedWelcomeRow(){return {id:'email',recipient:'customer@example.com',subject:'Welcome to The Good Food Edit',html:'content',text:'text',dedupeKey:'newsletter-confirmed-welcome:subscriber:1',createdAt:new Date(),attempts:0};}
it('uses only the dedicated newsletter sender with stable idempotency and unsubscribe headers',async()=>{
 process.env.NEWSLETTER_RESEND_API_KEY='mock';mockDb.emailOutbox.findMany.mockResolvedValue([confirmedWelcomeRow()]);
 mockDb.subscriber.findUnique.mockResolvedValue({email:'customer@example.com',isActive:true,unsubscribeVersion:1,newsletterConfirmedAt:new Date()});mockNewsletterSend.mockResolvedValue('mock-id');
 expect(await processEmailOutbox()).toEqual({sent:1,failed:0});expect(mockSend).not.toHaveBeenCalled();
 expect(mockNewsletterSend).toHaveBeenCalledWith(expect.objectContaining({key:'newsletter-confirmed-welcome:subscriber:1',headers:{'List-Unsubscribe':expect.stringContaining('signed-test-token'),'List-Unsubscribe-Post':'List-Unsubscribe=One-Click'}}));
});
it.each([{isActive:false,unsubscribeVersion:1,newsletterConfirmedAt:new Date()},{isActive:true,unsubscribeVersion:2,newsletterConfirmedAt:new Date()},{isActive:true,unsubscribeVersion:1,newsletterConfirmedAt:null}])('suppresses a welcome when consent or generation is no longer eligible',async state=>{
 process.env.NEWSLETTER_RESEND_API_KEY='mock';mockDb.emailOutbox.findMany.mockResolvedValue([confirmedWelcomeRow()]);mockDb.subscriber.findUnique.mockResolvedValue({email:'customer@example.com',...state});await processEmailOutbox();expect(mockNewsletterSend).not.toHaveBeenCalled();expect(mockSend).not.toHaveBeenCalled();
});
it('does not retry an uncertain newsletter welcome outside the provider dedupe window',async()=>{
 process.env.NEWSLETTER_RESEND_API_KEY='mock';mockDb.emailOutbox.findMany.mockResolvedValue([{...confirmedWelcomeRow(),createdAt:new Date(Date.now()-24*3600_000)}]);mockDb.subscriber.findUnique.mockResolvedValue({email:'customer@example.com',isActive:true,unsubscribeVersion:1,newsletterConfirmedAt:new Date()});await processEmailOutbox();expect(mockNewsletterSend).not.toHaveBeenCalled();expect(mockDb.emailOutbox.updateMany).toHaveBeenCalledWith(expect.objectContaining({data:expect.objectContaining({status:'failed'})}));
});

it('suppresses superseded business decisions and unverified recipients', async () => {
  mockDb.emailOutbox.findMany.mockResolvedValue([{ id: 'review', dedupeKey: 'business-review:shop:1:owner',
    subject: 'FreshPick business application: approved', recipient: 'owner@example.invalid', attempts: 0 }]);
  const findFirst = jest.fn().mockResolvedValueOnce({ supplier: { reviewVersion: 2, applicationStatus: 'rejected' } }).mockResolvedValue(null);
  Object.assign(mockDb, { user: { findFirst } });
  await processEmailOutbox();
  await processEmailOutbox();
  expect(findFirst).toHaveBeenCalledWith(expect.objectContaining({
    where: expect.objectContaining({ isEmailVerified: true, isBanned: false, supplierId: 'shop', id: 'owner' }),
  }));
  expect(mockSend).not.toHaveBeenCalled();
});

it('records a safe HTTP category without provider response content', async () => {
  mockSend.mockRejectedValue({ code: 403, message: 'private details' });
  await processEmailOutbox();
  expect(mockDb.emailOutbox.updateMany).toHaveBeenCalledWith(expect.objectContaining({
    data: expect.objectContaining({ lastError: 'Delivery HTTP 403: check sender verification and permissions' }),
  }));
});

it('delivers an approval from hello with a stable idempotency key and no double send', async () => {
  const original = global.fetch;
  const old = process.env.TRANSACTIONAL_RESEND_API_KEY;
  process.env.TRANSACTIONAL_RESEND_API_KEY = 'fixture';
  try {
    const send = jest.fn().mockResolvedValue({ ok: true, json: async () => ({ id: 'accepted' }) });
    global.fetch = send;
    Object.assign(mockDb, { user: { findFirst: jest.fn().mockResolvedValue({
      supplier: { reviewVersion: 2, applicationStatus: 'approved' },
    }) } });
    mockDb.emailOutbox.findMany.mockResolvedValue([{ id: 'decision', recipient: 'owner@example.invalid',
      dedupeKey: 'business-review:shop:2:owner', subject: 'FreshPick business application: approved',
      html: 'message', text: 'message', attempts: 0 }]);
    expect(await processEmailOutbox(1, 'decision')).toEqual({ sent: 1, failed: 0 });
    const [url, request] = send.mock.calls[0];
    expect(url).toBe('https://api.resend.com/emails');
    expect(request.headers['Idempotency-Key']).toBe('freshpick-transaction-decision');
    expect(JSON.parse(request.body)).toMatchObject({ from: 'FreshPick <hello@freshpick.lk>',
      reply_to: 'hello@freshpick.lk', to: ['owner@example.invalid'] });
    expect(mockSend).not.toHaveBeenCalled();
  } finally {
    global.fetch = original;
    if (old === undefined) delete process.env.TRANSACTIONAL_RESEND_API_KEY;
    else process.env.TRANSACTIONAL_RESEND_API_KEY = old;
  }
});

it.each(['support-email:old', 'newsletter-welcome:old:0'])('holds stale %s for review on restart', async dedupeKey => {
  mockDb.emailOutbox.findMany.mockResolvedValue([{ id: 'old', dedupeKey, createdAt: new Date(0), attempts: 0 }]);
  expect(await processEmailOutbox()).toEqual({ sent: 0, failed: 1 });
  expect(mockSend).not.toHaveBeenCalled();
});
