import { POST } from '@/app/api/b2b/leads/route';
import prisma from '@/lib/prisma';
import { sendEmail } from '@/lib/services/mailService';

jest.mock('@/lib/prisma', () => ({ __esModule: true, default: { businessLead: { create: jest.fn() } } }));
jest.mock('@/lib/services/mailService', () => ({ sendEmail: jest.fn() }));

const db = prisma as unknown as { businessLead: { create: jest.Mock } };
const request = (body: unknown) => new Request(
  'https://freshpick.lk/api/b2b/leads',
  { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) },
);
const lead = {
  organizationName: 'Acme & Sons',
  contactName: 'Ravi <script>',
  email: 'buyer@example.com',
  phone: '+94771234567',
  requirement: 'Weekly <b>produce</b>',
};

describe('POST /api/b2b/leads', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    db.businessLead.create.mockResolvedValue({ id: 'lead-1' });
    (sendEmail as jest.Mock).mockResolvedValue(undefined);
  });

  it('rejects incomplete or invalid lead details without writing to the database', async () => {
    const response = await POST(request({ organizationName: 'A', contactName: 'B', email: 'not-an-email', phone: '123' }));

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      ok: false,
      error: 'Please complete the required fields with valid details.',
    });
    expect(db.businessLead.create).not.toHaveBeenCalled();
    expect(sendEmail).not.toHaveBeenCalled();
  });

  it('stores the lead and emails a fully escaped notification', async () => {
    const response = await POST(request(lead));

    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({ ok: true, leadId: 'lead-1' });
    expect(db.businessLead.create).toHaveBeenCalledWith({ data: lead });

    expect(sendEmail).toHaveBeenCalledTimes(1);
    const [recipient, subject, html] = (sendEmail as jest.Mock).mock.calls[0];
    expect(recipient).toBe(process.env.B2B_INQUIRY_EMAIL || 'concierge@freshpick.lk');
    expect(subject).toContain('Acme & Sons');
    expect(html).toContain('Acme &amp; Sons');
    expect(html).toContain('Ravi &lt;script&gt;');
    expect(html).toContain('Weekly &lt;b&gt;produce&lt;/b&gt;');
    expect(html).not.toContain('<script>');
  });

  it('keeps the saved lead when the notification email fails', async () => {
    (sendEmail as jest.Mock).mockRejectedValue(new Error('mail provider unavailable'));

    const response = await POST(request(lead));

    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({ ok: true, leadId: 'lead-1' });
  });

  it('returns 500 when the lead cannot be persisted', async () => {
    db.businessLead.create.mockRejectedValue(new Error('connection reset'));

    const response = await POST(request(lead));

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({
      ok: false,
      error: 'Unable to submit your application. Please try again.',
    });
    expect(sendEmail).not.toHaveBeenCalled();
  });
});
