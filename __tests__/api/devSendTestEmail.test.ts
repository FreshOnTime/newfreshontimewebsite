import type { NextRequest } from 'next/server';
import { POST } from '@/app/api/dev/send-test-email/route';
import { sendEmail } from '@/lib/services/mailService';

jest.mock('@/lib/services/mailService', () => ({ sendEmail: jest.fn() }));

const request = (body: unknown, secret?: string) => ({
  headers: new Headers(secret ? { 'x-dev-email-secret': secret } : {}),
  json: async () => body,
}) as unknown as NextRequest;

const originalNodeEnv = process.env.NODE_ENV;
const originalDevSecret = process.env.DEV_EMAIL_SECRET;
const originalFrom = process.env.SENDGRID_FROM_EMAIL;

// next-env types mark NODE_ENV readonly, so route tests set it via defineProperty.
const setNodeEnv = (value: 'development' | 'production' | 'test') =>
  Object.defineProperty(process.env, 'NODE_ENV', { value, configurable: true, writable: true, enumerable: true });

describe('POST /api/dev/send-test-email', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (sendEmail as jest.Mock).mockResolvedValue(undefined);
  });

  afterEach(() => {
    setNodeEnv(originalNodeEnv);
    if (originalDevSecret === undefined) delete process.env.DEV_EMAIL_SECRET;
    else process.env.DEV_EMAIL_SECRET = originalDevSecret;
    if (originalFrom === undefined) delete process.env.SENDGRID_FROM_EMAIL;
    else process.env.SENDGRID_FROM_EMAIL = originalFrom;
  });

  it('sends an explicit test message outside production', async () => {
    setNodeEnv('test');

    const response = await POST(request({
      to: 'ops@example.com',
      subject: 'Hello',
      html: '<p>Hi</p>',
      text: 'Hi',
    }));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      message: 'Email queued; check the email worker and provider activity',
    });
    expect(sendEmail).toHaveBeenCalledWith('ops@example.com', 'Hello', '<p>Hi</p>', 'Hi');
  });

  it('falls back to the configured sender and default copy', async () => {
    setNodeEnv('test');
    process.env.SENDGRID_FROM_EMAIL = 'sender@example.com';

    await POST(request({}));

    expect(sendEmail).toHaveBeenCalledWith(
      'sender@example.com',
      'Test email from FreshOnTime',
      '<p>This is a test email.</p>',
      'Test email',
    );
  });

  it('refuses production requests without the dev secret', async () => {
    setNodeEnv('production');
    process.env.DEV_EMAIL_SECRET = 'expected-secret';

    const response = await POST(request({ to: 'ops@example.com' }));

    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: 'Not allowed' });
    expect(sendEmail).not.toHaveBeenCalled();
  });

  it('allows production requests that present the dev secret', async () => {
    setNodeEnv('production');
    process.env.DEV_EMAIL_SECRET = 'expected-secret';

    const response = await POST(request({ to: 'ops@example.com' }, 'expected-secret'));

    expect(response.status).toBe(200);
    expect(sendEmail).toHaveBeenCalled();
  });

  it('returns 500 when the mail service rejects the message', async () => {
    setNodeEnv('test');
    (sendEmail as jest.Mock).mockRejectedValue(new Error('provider unavailable'));

    const response = await POST(request({ to: 'ops@example.com' }));

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: 'Failed to send test email' });
  });
});
