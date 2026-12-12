import type { NextRequest } from 'next/server';
import { POST } from '@/app/api/suppliers/menu-assist/route';
import prisma from '@/lib/prisma';
import { validateOrigin, checkRateLimit } from '@/lib/middleware/adminAuth';

jest.mock('@/lib/auth', () => ({ requireAuth: (handler: unknown) => handler }));
jest.mock('@/lib/middleware/adminAuth', () => ({
  validateOrigin: jest.fn(),
  checkRateLimit: jest.fn(),
}));
jest.mock('@/lib/prisma', () => ({
  __esModule: true,
  default: { user: { findUnique: jest.fn() } },
}));

const db = prisma as unknown as { user: { findUnique: jest.Mock } };
const originAllowed = validateOrigin as jest.Mock;
const rateLimited = checkRateLimit as jest.Mock;
const fetchMock = jest.fn();
const originalFetch = global.fetch;

const request = (body: unknown) => ({
  user: { userId: 'supplier-user', role: 'supplier' },
  headers: new Headers(),
  json: async () => body,
}) as unknown as NextRequest;
const validBody = {
  text: 'Rice and curry, chicken curry, dhal',
  kind: 'Prepared food',
  consent: true,
};

beforeEach(() => {
  jest.clearAllMocks();
  originAllowed.mockReturnValue(true);
  rateLimited.mockReturnValue(true);
  db.user.findUnique.mockResolvedValue({
    supplier: { id: 'sup-1', status: 'active', applicationStatus: 'approved' },
  });
  process.env.FRESHPICK_AI_MENU_URL = 'https://ai.example.com/v1/chat/completions';
  process.env.FRESHPICK_AI_MENU_MODEL = 'test-model';
  process.env.FRESHPICK_AI_MENU_KEY = 'ai-key';
  global.fetch = fetchMock as unknown as typeof fetch;
});

afterEach(() => {
  delete process.env.FRESHPICK_AI_MENU_URL;
  delete process.env.FRESHPICK_AI_MENU_MODEL;
  delete process.env.FRESHPICK_AI_MENU_KEY;
});

afterAll(() => {
  global.fetch = originalFetch;
});

describe('POST supplier menu assist', () => {
  it('rejects foreign origins and invalid menu submissions before any AI call', async () => {
    originAllowed.mockReturnValueOnce(false);
    const foreign = await POST(request(validBody));
    expect(foreign.status).toBe(403);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(db.user.findUnique).not.toHaveBeenCalled();

    const invalid = await POST(request({ text: 'hi', kind: 'Prepared food', consent: true }));
    expect(invalid.status).toBe(400);
    expect(await invalid.json()).toEqual({
      error: 'Enter public menu text and consent to external processing.',
    });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(db.user.findUnique).not.toHaveBeenCalled();
  });

  it('returns configuration and rate-limit failures without calling the provider', async () => {
    delete process.env.FRESHPICK_AI_MENU_URL;
    const disabled = await POST(request(validBody));
    expect(disabled.status).toBe(503);
    expect(await disabled.json()).toEqual({
      error: 'AI menu assistance is not enabled. Use the free paste or CSV import instead.',
    });
    expect(fetchMock).not.toHaveBeenCalled();

    process.env.FRESHPICK_AI_MENU_URL = 'https://ai.example.com/v1/chat/completions';
    rateLimited.mockReturnValueOnce(false);
    const throttled = await POST(request(validBody));
    expect(throttled.status).toBe(429);
    expect(await throttled.json()).toEqual({ error: 'Please wait before another AI preview.' });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(db.user.findUnique).not.toHaveBeenCalled();
  });

  it('requires an approved supplier and maps upstream failures', async () => {
    db.user.findUnique.mockResolvedValueOnce({
      supplier: { id: 'sup-1', status: 'pending', applicationStatus: 'pending' },
    });
    const denied = await POST(request(validBody));
    expect(denied.status).toBe(403);
    expect(await denied.json()).toEqual({ error: 'Approved business access required.' });
    expect(fetchMock).not.toHaveBeenCalled();

    fetchMock.mockResolvedValueOnce({ ok: false, status: 503 });
    const unavailable = await POST(request(validBody));
    expect(unavailable.status).toBe(502);
    expect(await unavailable.json()).toEqual({
      error: 'AI preview unavailable. Try the free paste importer.',
    });
  });

  it('returns normalised draft rows without creating listings', async () => {
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        choices: [
          {
            message: {
              content: JSON.stringify({
                rows: [{ name: 'Rice pack', description: 'Rice and curry', price: 750 }],
              }),
            },
          },
        ],
      }),
    });

    const response = await POST(request(validBody));
    expect(response.status).toBe(200);
    expect(response.headers.get('Cache-Control')).toBe('private, no-store');
    expect(await response.json()).toEqual({
      rows: [
        {
          name: 'Rice pack',
          description: 'Rice and curry',
          price: 750,
          kind: 'Prepared food',
          madeToOrder: false,
          dietaryTags: [],
        },
      ],
    });

    expect(fetchMock).toHaveBeenCalledWith(
      'https://ai.example.com/v1/chat/completions',
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({ Authorization: 'Bearer ai-key' }),
        body: expect.stringContaining('Rice and curry'),
      }),
    );
    expect(db.user.findUnique).toHaveBeenCalledTimes(1);
  });
});
