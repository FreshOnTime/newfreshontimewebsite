import type { NextRequest } from 'next/server';
import { GET, PUT } from '@/app/api/admin/customers/[id]/route';
import { logAuditAction } from '@/lib/middleware/adminAuth';
import prisma from '@/lib/prisma';

jest.mock('@/lib/middleware/adminAuth', () => ({
  requireAdmin: (handler: unknown) => handler,
  logAuditAction: jest.fn(),
}));
jest.mock('@/lib/prisma', () => ({
  __esModule: true,
  default: {
    user: { findUnique: jest.fn(), findFirst: jest.fn(), update: jest.fn() },
    order: { aggregate: jest.fn() },
    address: { create: jest.fn(), update: jest.fn() },
  },
}));

const db = prisma as unknown as {
  user: { findUnique: jest.Mock; findFirst: jest.Mock; update: jest.Mock };
  order: { aggregate: jest.Mock };
  address: { create: jest.Mock; update: jest.Mock };
};
const registrationAddress = {
  id: 'a1', streetAddress: '1 Market Road', city: 'Colombo', state: 'Western',
  postalCode: '00100', countryCode: 'LK',
};
const customer = {
  id: 'cust-1', firstName: 'Nimal', lastName: 'Perera', email: 'nimal@example.com',
  phoneNumber: '0771234567', role: 'customer',
  createdAt: new Date('2026-10-01T00:00:00.000Z'), addresses: [registrationAddress],
};
const request = (body: unknown) => ({
  url: 'https://freshpick.lk/api/admin/customers/cust-1',
  json: async () => body,
  user: { userId: 'admin-1' },
}) as unknown as NextRequest;
const ctx = { params: Promise.resolve({ id: 'cust-1' }) };

beforeEach(() => {
  jest.clearAllMocks();
  db.user.findUnique.mockResolvedValue(customer);
  db.user.findFirst.mockResolvedValue(null);
  db.user.update.mockImplementation(async ({ data }: { data: Record<string, unknown> }) => ({ ...customer, ...data, addresses: [] }));
  db.order.aggregate.mockResolvedValue({ _count: { _all: 0 }, _sum: { total: null }, _max: { createdAt: null } });
  db.address.create.mockResolvedValue({ id: 'a-new' });
  db.address.update.mockResolvedValue({});
});

describe('Admin customer detail route', () => {
  it('returns 404 for a user that is not a customer', async () => {
    db.user.findUnique.mockResolvedValue({ ...customer, role: 'admin', addresses: [] });
    const response = await GET(request({}), ctx);
    expect(response.status).toBe(404);
    expect((await response.json()).error).toBe('Customer not found');
    expect(db.order.aggregate).not.toHaveBeenCalled();
  });

  it('returns the customer with order statistics', async () => {
    db.order.aggregate.mockResolvedValue({
      _count: { _all: 2 },
      _sum: { total: '150.50' },
      _max: { createdAt: new Date('2026-10-05T00:00:00.000Z') },
    });
    const response = await GET(request({}), ctx);
    expect(response.status).toBe(200);
    expect((await response.json()).customer).toMatchObject({
      _id: 'cust-1', name: 'Nimal Perera', totalOrders: 2, totalSpent: 150.5,
      address: { street: '1 Market Road', city: 'Colombo', zipCode: '00100', country: 'LK' },
    });
  });

  it('refuses an address when the customer has no phone number', async () => {
    db.user.findUnique.mockResolvedValue({ ...customer, phoneNumber: null, addresses: [] });
    const response = await PUT(request({
      address: { street: '1 Market Road', city: 'Colombo', state: 'Western', zipCode: '00100', country: 'LK' },
    }), ctx);
    expect(response.status).toBe(400);
    expect((await response.json()).error).toMatch(/phone number/i);
    expect(db.user.update).not.toHaveBeenCalled();
  });

  it('updates the customer, creates the registration address and audits it', async () => {
    const original = { ...customer, addresses: [] };
    const fresh = { ...customer, addresses: [registrationAddress] };
    db.user.findUnique
      .mockResolvedValueOnce(original)
      .mockResolvedValueOnce(fresh);

    const response = await PUT(request({
      name: 'Nimal Perera',
      email: 'nimal@example.com',
      address: { street: '1 Market Road', city: 'Colombo', state: 'Western', zipCode: '00100', country: 'LK' },
    }), ctx);
    expect(response.status).toBe(200);
    expect(db.address.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        userId: 'cust-1', recipientName: 'Nimal', phoneNumber: '0771234567',
        isRegistration: true, streetAddress: '1 Market Road', city: 'Colombo', countryCode: 'LK',
      }),
    });
    expect((await response.json()).customer).toMatchObject({ _id: 'cust-1', name: 'Nimal Perera' });
    expect(logAuditAction).toHaveBeenCalledWith(
      'admin-1', 'update', 'customer', 'cust-1', expect.any(Object), expect.any(Object), expect.anything(),
    );
  });
});
