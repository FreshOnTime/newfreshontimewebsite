import type { NextResponse } from 'next/server';
import {
  sendCreated,
  sendSuccess,
  sendBadRequest,
  sendUnauthorized,
  sendForbidden,
  sendNotFound,
  sendConflict,
  sendInternalError,
  sendTooManyRequests,
} from '@/lib/utils/apiResponses';

interface ApiBody {
  success: boolean;
  message: string;
  data?: unknown;
  metadata: { timestamp: Date; [key: string]: unknown };
}

async function bodyOf(response: NextResponse): Promise<ApiBody> {
  return (await response.json()) as ApiBody;
}

describe('apiResponses', () => {
  it('sendSuccess returns a 200 envelope with data and a fresh timestamp', async () => {
    const response = sendSuccess('Saved', { id: 'product-1' });

    expect(response.status).toBe(200);
    const body = await bodyOf(response);
    expect(body).toMatchObject({
      success: true,
      message: 'Saved',
      data: { id: 'product-1' },
    });
    expect(body.metadata.timestamp).toBeInstanceOf(Date);
  });

  it('sendSuccess applies its default message', async () => {
    const body = await bodyOf(sendSuccess());

    expect(body.message).toBe('Request successful');
    expect(body.success).toBe(true);
    expect(body.data).toBeUndefined();
  });

  it('sendCreated returns a 201 envelope', async () => {
    const response = sendCreated('Order created', { id: 'order-1' });

    expect(response.status).toBe(201);
    const body = await bodyOf(response);
    expect(body).toMatchObject({
      success: true,
      message: 'Order created',
      data: { id: 'order-1' },
    });
  });

  it('sendCreated applies its default message', async () => {
    const body = await bodyOf(sendCreated());

    expect(body.message).toBe('Resource created successfully');
    expect(body.success).toBe(true);
  });

  const errorResponses: Array<
    [
      string,
      (message?: string, metadata?: Record<string, unknown>) => NextResponse,
      number,
      string,
    ]
  > = [
    ['sendBadRequest', sendBadRequest, 400, 'Bad request'],
    ['sendUnauthorized', sendUnauthorized, 401, 'Unauthorized'],
    ['sendForbidden', sendForbidden, 403, 'Forbidden'],
    ['sendNotFound', sendNotFound, 404, 'Resource not found'],
    ['sendConflict', sendConflict, 409, 'Conflict'],
    ['sendInternalError', sendInternalError, 500, 'Internal server error'],
    ['sendTooManyRequests', sendTooManyRequests, 429, 'Too many requests'],
  ];

  it.each(errorResponses)(
    '%s returns the expected status, default message and failure flag',
    async (
      _name: string,
      send: (message?: string, metadata?: Record<string, unknown>) => NextResponse,
      status: number,
      message: string
    ) => {
      const response = send();

      expect(response.status).toBe(status);
      const body = await bodyOf(response);
      expect(body.success).toBe(false);
      expect(body.message).toBe(message);
      expect(body.data).toBeUndefined();
      expect(body.metadata.timestamp).toBeInstanceOf(Date);
    }
  );

  it.each(errorResponses)(
    '%s forwards a custom message',
    async (
      _name: string,
      send: (message?: string, metadata?: Record<string, unknown>) => NextResponse,
      _status: number,
      _message: string
    ) => {
      const body = await bodyOf(send('Custom failure'));

      expect(body.message).toBe('Custom failure');
      expect(body.success).toBe(false);
    }
  );

  it('merges caller metadata and lets an explicit timestamp win', async () => {
    const fixed = new Date('2026-01-02T03:04:05.000Z');
    const body = await bodyOf(
      sendSuccess('ok', { id: 'x' }, { requestId: 'req-1', timestamp: fixed })
    );

    expect(body.metadata).toEqual({ timestamp: fixed, requestId: 'req-1' });
  });

  it('preserves falsy data values', async () => {
    expect((await bodyOf(sendSuccess('zero', 0))).data).toBe(0);
    expect((await bodyOf(sendSuccess('false', false))).data).toBe(false);
    expect((await bodyOf(sendSuccess('empty', { items: [] }))).data).toEqual({ items: [] });
  });
});
