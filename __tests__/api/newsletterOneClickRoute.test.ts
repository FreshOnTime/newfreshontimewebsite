jest.mock('next/server', () => {
  class NextResponse {
    status: number;
    body: unknown;
    headers: Headers;

    constructor(body?: unknown, init?: { status?: number; headers?: HeadersInit }) {
      this.status = init?.status ?? 200;
      this.body = body;
      this.headers = new Headers(init?.headers);
    }

    static json(data: unknown, init?: { status?: number; headers?: HeadersInit }) {
      return new NextResponse(data, init);
    }

    async json() {
      return this.body;
    }
  }

  return { NextResponse, NextRequest: class {} };
});

import { POST } from '@/app/api/newsletter/one-click/route';
import prisma from '@/lib/prisma';
import { readUnsubscribeToken } from '@/lib/newsletterTokens';

jest.mock('@/lib/prisma', () => ({
  __esModule: true,
  default: { subscriber: { updateMany: jest.fn() } },
}));
jest.mock('@/lib/newsletterTokens', () => ({ readUnsubscribeToken: jest.fn() }));

const updateMany = (prisma as unknown as {
  subscriber: { updateMany: jest.Mock };
}).subscriber.updateMany;
const readToken = readUnsubscribeToken as jest.Mock;

function request(token: string, body = 'List-Unsubscribe=One-Click') {
  return new Request(`https://freshpick.lk/api/newsletter/one-click?token=${token}`, {
    method: 'POST',
    body,
  });
}

beforeEach(() => {
  jest.clearAllMocks();
  readToken.mockReturnValue({ id: 'subscriber-1', version: 2 });
  updateMany.mockResolvedValue({ count: 1 });
});

describe('POST /api/newsletter/one-click', () => {
  it('rejects an invalid unsubscribe token without changing the subscriber', async () => {
    readToken.mockReturnValue(null);

    const response = await POST(request('invalid-token'));

    expect(response.status).toBe(400);
    expect(updateMany).not.toHaveBeenCalled();
  });

  it('requires the RFC 8058 one-click body and rejects oversized payloads', async () => {
    expect((await POST(request('signed-token', ''))).status).toBe(400);
    expect((await POST(request('signed-token', 'x'.repeat(257)))).status).toBe(400);
    expect(updateMany).not.toHaveBeenCalled();
  });

  it('unsubscribes the token holder on a valid one-click request', async () => {
    const response = await POST(request('signed-token'));

    expect(response.status).toBe(204);
    expect(updateMany).toHaveBeenCalledWith({
      where: { id: 'subscriber-1', unsubscribeVersion: 2 },
      data: { isActive: false, unsubscribedAt: expect.any(Date) },
    });
  });

  it('returns a temporary failure when the unsubscribe write fails', async () => {
    updateMany.mockRejectedValue(new Error('database offline'));

    const response = await POST(request('signed-token'));

    expect(response.status).toBe(503);
    expect(updateMany).toHaveBeenCalledTimes(1);
  });
});
