import type { NextRequest } from 'next/server';
import prisma from '@/lib/prisma';
import { POST } from '@/app/api/suppliers/maker/route';
import { POST as UPLOAD } from '@/app/api/suppliers/upload/route';
import { GET as ME } from '@/app/api/auth/me/route';

jest.mock('@/lib/auth', () => ({ requireAuth: (handler: unknown) => handler }));
jest.mock('@/lib/services/mailService', () => ({ sendEmail: jest.fn() }));
jest.mock('@/lib/prisma', () => {
  const client: Record<string, unknown> = {
    user: { findUnique: jest.fn() },
    supplier: { updateMany: jest.fn(), findUnique: jest.fn() },
    makerItem: { create: jest.fn(), updateMany: jest.fn(), findFirst: jest.fn(), upsert: jest.fn() },
    makerBatch: { create: jest.fn(), updateMany: jest.fn() },
    wholesaleListing: { updateMany: jest.fn() },
  };
  client.$transaction = jest.fn((run: (tx: unknown) => unknown) => run(client));
  return { __esModule: true, default: client };
});
const db = prisma as unknown as Record<string, Record<string, jest.Mock>> & { $transaction: jest.Mock };
const business = (offeringModel: string) => ({ id: 'business-1', status: 'active', applicationStatus: 'approved', makerHandle: 'demo', offeringModel });
const item = { action: 'item', name: 'Chocolate cake', description: 'Fresh cake', kind: 'Bakery', price: 3500, image: null, madeToOrder: true, published: true };
const profile = { action: 'profile', handle: 'demo', bio: '', town: 'Colombo', phone: '0771234567', fulfilment: 'Pickup', published: true };
let caller = 0;
function send(body: unknown) {
  return POST(Object.assign(new Request('http://localhost/api/suppliers/maker', {
    method: 'POST', headers: { 'Content-Type': 'application/json', host: 'localhost', origin: 'http://localhost' }, body: JSON.stringify(body),
  }), { user: { userId: 'user-' + ++caller, role: 'supplier' } }) as unknown as NextRequest, {});
}
beforeEach(() => {
  jest.clearAllMocks();
  db.supplier.updateMany.mockResolvedValue({ count: 1 });
  db.makerItem.create.mockResolvedValue({ id: 'item-1' });
});

describe('service-only businesses', () => {
  beforeEach(() => db.user.findUnique.mockResolvedValue({ supplier: business('services') }));

  it.each([
    ['item', item],
    ['item edit', { ...item, id: 'item-1' }],
    ['import', { action: 'importDrafts', rows: [{ name: 'Cake', description: 'Fresh', kind: 'Bakery', price: 100 }] }],
  ])('cannot save products through the API: %s', async (_, body) => {
    const response = await send(body);
    expect(response.status).toBe(403);
    expect((await response.json()).error).toMatch(/services only/i);
    expect(db.makerItem.create).not.toHaveBeenCalled();
    expect(db.makerItem.updateMany).not.toHaveBeenCalled();
    expect(db.makerItem.upsert).not.toHaveBeenCalled();
  });
  it('cannot upload a product catalogue', async () => {
    db.user.findUnique.mockResolvedValue({ id: 'user', supplierId: 'business-1' });
    db.supplier.findUnique.mockResolvedValue(business('services'));
    const response = await UPLOAD({ user: { userId: 'user' }, headers: new Headers() } as unknown as NextRequest, undefined);
    expect(response.status).toBe(403);
  });
  it('can still update the profile and its services', async () => {
    expect((await send({ ...profile, services: ['Wedding catering'] })).status).toBe(200);
    expect(db.supplier.updateMany).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ businessOfferingLabels: ['Wedding catering'] }) }));
  });
});

describe('changing what a business offers', () => {
  beforeEach(() => db.user.findUnique.mockResolvedValue({ supplier: business('both') }));

  it('hides published products and trade listings when moving to services only, without deleting them', async () => {
    expect((await send({ ...profile, offeringModel: 'services' })).status).toBe(200);
    expect(db.$transaction).toHaveBeenCalled();
    expect(db.makerItem.updateMany).toHaveBeenCalledWith({ where: { supplierId: 'business-1', published: true }, data: { published: false } });
    expect(db.wholesaleListing.updateMany).toHaveBeenCalledWith({ where: { published: true, item: { supplierId: 'business-1' } }, data: { published: false } });
  });
  it('leaves products alone when the profile change is refused', async () => {
    db.supplier.updateMany.mockResolvedValue({ count: 0 });
    expect((await send({ ...profile, offeringModel: 'services' })).status).toBe(409);
    expect(db.makerItem.updateMany).not.toHaveBeenCalled();
  });
  it('leaves products alone for every other save', async () => {
    expect((await send(profile)).status).toBe(200);
    expect(db.makerItem.updateMany).not.toHaveBeenCalled();
    expect(db.supplier.updateMany.mock.calls[0][0].data).not.toHaveProperty('offeringModel');
  });
  it('rejects unknown values', async () => {
    expect((await send({ ...profile, offeringModel: 'everything' })).status).toBe(400);
  });
});

describe('session check', () => {
  const request = (path: string) => ({ url: 'http://localhost' + path, cookies: { get: () => undefined } }) as unknown as NextRequest;
  it('answers public pages normally when nobody is signed in', async () => {
    const response = await ME(request('/api/auth/me?optional=1'));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ user: null, canRefresh: false });
  });
  it('still refuses callers that need a user', async () => {
    expect((await ME(request('/api/auth/me'))).status).toBe(401);
  });
});
