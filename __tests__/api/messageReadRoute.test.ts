import type { NextRequest } from 'next/server';
import { PUT } from '@/app/api/messages/[id]/read/route';
import prisma from '@/lib/prisma';

jest.mock('@/lib/middleware/auth', () => ({ withAuth: (handler: unknown) => handler }));
jest.mock('@/lib/prisma', () => ({
  __esModule: true,
  default: { message: { findUnique: jest.fn(), updateMany: jest.fn() } },
}));

const db = prisma as unknown as {
  message: { findUnique: jest.Mock; updateMany: jest.Mock };
};

function request(userId = 'customer-1') {
  return {
    user: { _id: userId },
    headers: new Headers(),
  } as unknown as NextRequest;
}

const context = { params: Promise.resolve({ id: 'message-1' }) };

beforeEach(() => {
  jest.clearAllMocks();
});

describe('PUT /api/messages/[id]/read', () => {
  it('returns not found when the message does not exist', async () => {
    db.message.findUnique.mockResolvedValue(null);

    const response = await PUT(request(), context);

    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ success: false, message: 'Message not found' });
    expect(db.message.updateMany).not.toHaveBeenCalled();
  });

  it('does not let a customer mark another recipient\'s message as read', async () => {
    db.message.findUnique.mockResolvedValue({ id: 'message-1', recipientId: 'someone-else' });

    const response = await PUT(request(), context);

    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ success: false, message: 'Message not found' });
    expect(db.message.updateMany).not.toHaveBeenCalled();
  });

  it('marks an owned message as read', async () => {
    db.message.findUnique.mockResolvedValue({ id: 'message-1', recipientId: 'customer-1' });
    db.message.updateMany.mockResolvedValue({ count: 1 });

    const response = await PUT(request(), context);

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      success: true,
      data: { _id: 'message-1', isRead: true },
    });
    expect(db.message.updateMany).toHaveBeenCalledWith({
      where: { id: 'message-1', recipientId: 'customer-1' },
      data: { isRead: true },
    });
  });

  it('reports not found when a concurrent read changes the message first', async () => {
    db.message.findUnique.mockResolvedValue({ id: 'message-1', recipientId: 'customer-1' });
    db.message.updateMany.mockResolvedValue({ count: 0 });

    const response = await PUT(request(), context);

    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ success: false, message: 'Message not found' });
  });
});
