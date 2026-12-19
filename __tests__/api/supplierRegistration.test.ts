import type { NextRequest } from 'next/server';
import { POST } from '@/app/api/suppliers/register/route';
import { verifyToken } from '@/lib/auth';
import prisma from '@/lib/prisma';

jest.mock('@/lib/auth', () => ({ verifyToken: jest.fn() }));
jest.mock('@/lib/utils/rateLimit', () => ({ withRateLimit: (handler: unknown) => handler }));
jest.mock('@/lib/prisma', () => ({
  __esModule: true,
  default: {
    $transaction: jest.fn(),
    user: { findUnique: jest.fn(), updateMany: jest.fn(), findMany: jest.fn() },
    supplier: { findMany:jest.fn(),findUnique: jest.fn(), findFirst: jest.fn(), create: jest.fn(), update: jest.fn() },
    notification: { createMany: jest.fn() }, emailOutbox:{upsert:jest.fn()},
  },
}));

const body = {
  companyName: 'Market producer',
  contactName: 'Producer',
  phone: '0771234567',
  email: 'supplier@example.com',
  address: { addressLine1: 'Market Road', city: 'Colombo', province: 'Western', postalCode: '00100', country: 'Sri Lanka' },
  productListCsv: 'Tomatoes\nLeafy greens\nCoconut',
};
const request = (data: unknown = body) => ({ json: async () => data }) as NextRequest;

beforeEach(() => {
  jest.clearAllMocks();
  (verifyToken as jest.Mock).mockResolvedValue({ userId: 'customer', role: 'customer' });
  (prisma.$transaction as jest.Mock).mockImplementation(fn => fn(prisma));
  (prisma.user.findUnique as jest.Mock).mockResolvedValue({ id: 'customer', role: 'customer', supplierId: null, isBanned: false });
  (prisma.user.updateMany as jest.Mock).mockResolvedValue({ count: 1 });
  (prisma.user.findMany as jest.Mock).mockResolvedValue([{ id: 'admin-1' }]);
  (prisma.supplier.findFirst as jest.Mock).mockResolvedValue(null);
  (prisma.supplier.findMany as jest.Mock).mockResolvedValue([]);
  (prisma.supplier.create as jest.Mock).mockResolvedValue({ id: 'new-supplier', name: body.companyName, notes: body.productListCsv });
  (prisma.supplier.update as jest.Mock).mockResolvedValue({ id: 'own-supplier', name: body.companyName, notes: body.productListCsv, applicationStatus: 'pending' });
  (prisma.notification.createMany as jest.Mock).mockResolvedValue({ count: 1 });
});

it('requires an authenticated account before saving supplier data', async () => {
  (verifyToken as jest.Mock).mockResolvedValue(null);
  expect((await POST(request())).status).toBe(401);
  expect(prisma.$transaction).not.toHaveBeenCalled();
});

it('atomically saves the supplier, catalogue note and account link', async () => {
  expect((await POST(request())).status).toBe(201);
  expect(prisma.supplier.create).toHaveBeenCalledWith(expect.objectContaining({
    data: expect.objectContaining({
      notes: body.productListCsv,
      phone: '+94771234567',
      applicationStatus: 'pending',
      status: 'inactive',
    }),
  }));
  expect(prisma.user.updateMany).toHaveBeenCalledWith({
    where: { id: 'customer', supplierId: null },
    data: { supplierId: 'new-supplier', role: 'supplier' },
  });
  expect(prisma.notification.createMany).toHaveBeenCalledWith(expect.objectContaining({
    data: [expect.objectContaining({
      targetUserId: 'admin-1',
      link: '/admin/supplier-applications',
      title: 'New supplier application',
    })],
  }));
});

it('lets an already-linked pending supplier complete or correct the proposed catalogue', async () => {
  (prisma.user.findUnique as jest.Mock).mockResolvedValue({ id: 'customer', role: 'supplier', supplierId: 'own-supplier', isBanned: false });
  (prisma.supplier.findUnique as jest.Mock).mockResolvedValue({ id: 'own-supplier', name: 'Old name', applicationStatus: 'pending', reviewVersion:2 });
  const response = await POST(request());
  expect(response.status).toBe(200);
  expect(prisma.supplier.update).toHaveBeenCalledWith(expect.objectContaining({
    where: { id: 'own-supplier',applicationStatus:'pending',reviewVersion:2 },
    data: expect.objectContaining({ reviewVersion:{increment:1},notes: body.productListCsv, name: body.companyName }),
  }));
  expect(await response.json()).toMatchObject({ message: 'Supplier application updated' });
  expect(prisma.notification.createMany).toHaveBeenCalledWith(expect.objectContaining({
    data: [expect.objectContaining({ title: 'Supplier application updated' })],
  }));
});

it('does not rewrite an already-approved supplier through the registration form', async () => {
  (prisma.user.findUnique as jest.Mock).mockResolvedValue({ id: 'customer', role: 'supplier', supplierId: 'own-supplier', isBanned: false });
  (prisma.supplier.findUnique as jest.Mock).mockResolvedValue({ id: 'own-supplier', applicationStatus: 'approved' });
  const response = await POST(request());
  expect(response.status).toBe(409);
  expect(prisma.supplier.update).not.toHaveBeenCalled();
});

it('never claims an unrelated supplier based on submitted contact details', async () => {
  (prisma.supplier.findFirst as jest.Mock).mockResolvedValue({ id: 'another-supplier' });
  expect((await POST(request())).status).toBe(409);
  expect(prisma.supplier.create).not.toHaveBeenCalled();
  expect(prisma.user.updateMany).not.toHaveBeenCalled();
});

it('returns failure when a concurrent account link changes rather than reporting success', async () => {
  (prisma.user.updateMany as jest.Mock).mockResolvedValue({ count: 0 });
  expect((await POST(request())).status).toBe(409);
});

it('rejects administrator business registration', async () => {
  (prisma.user.findUnique as jest.Mock).mockResolvedValue({ id: 'admin', role: 'admin', supplierId: null, isBanned: false });
  expect((await POST(request())).status).toBe(403);
  expect(prisma.user.updateMany).not.toHaveBeenCalled();
});

it('rejects malformed supplier details before starting a transaction', async () => {
  expect((await POST(request({ ...body, companyName: ' ', address: {} }))).status).toBe(400);
  expect(prisma.$transaction).not.toHaveBeenCalled();
});

it('keeps the application successful if the admin notification channel is temporarily unavailable', async () => {
  const log = jest.spyOn(console, 'error').mockImplementation(() => {});
  (prisma.user.findMany as jest.Mock).mockRejectedValue(new Error('notifications offline'));
  expect((await POST(request())).status).toBe(201);
  log.mockRestore();
});

it('returns a recoverable failure when saving the supplier link fails', async () => {
  const log = jest.spyOn(console, 'error').mockImplementation(() => {});
  (prisma.user.updateMany as jest.Mock).mockRejectedValue(new Error('offline'));
  const response = await POST(request());
  expect(response.status).toBe(500);
  expect(JSON.stringify(await response.json())).not.toContain('offline');
  log.mockRestore();
});

it('accepts a maker application with a town and contact details only', async () => {
  const response = await POST(request({ companyName: 'Nawala Kitchen', town: 'Nawala', contactName: 'Cook', phone: body.phone }));
  expect(response.status).toBe(201);
  expect(prisma.supplier.create).toHaveBeenCalledWith(expect.objectContaining({
    data: expect.objectContaining({ city: 'Nawala', makerTown: 'Nawala', applicationStatus: 'pending', notes: undefined }),
  }));
});

it('registers a restaurant for review using the existing business account workflow',async()=>{
 expect((await POST(request({...body,businessType:'restaurant'}))).status).toBe(201);
 expect(prisma.supplier.create).toHaveBeenCalledWith(expect.objectContaining({data:expect.objectContaining({businessType:'restaurant',applicationStatus:'pending',status:'inactive'})}));
});
it('rejects unsupported business types before any writes',async()=>{
 expect((await POST(request({...body,businessType:'invalid'}))).status).toBe(400);
 expect(prisma.$transaction).not.toHaveBeenCalled();
});

it('persists a gift creator with multiple validated specialities',async()=>{
 expect((await POST(request({...body,businessType:'gift_creator',businessSpecialties:['food-hampers','corporate-gifts','food-hampers']}))).status).toBe(201);
 expect(prisma.supplier.create).toHaveBeenCalledWith(expect.objectContaining({data:expect.objectContaining({businessType:'gift_creator',businessSpecialties:['food-hampers','corporate-gifts']})}));
});
it('rejects unrecognised business specialities before any writes',async()=>{
 expect((await POST(request({...body,businessSpecialties:['invalid']}))).status).toBe(400);
 expect(prisma.$transaction).not.toHaveBeenCalled();
});

it('rejects a pending application edit when another business owns its contact details',async()=>{
 (prisma.user.findUnique as jest.Mock).mockResolvedValue({id:'customer',role:'supplier',supplierId:'own-supplier',isBanned:false});
 (prisma.supplier.findUnique as jest.Mock).mockResolvedValue({id:'own-supplier',applicationStatus:'pending',reviewVersion:2});
 (prisma.supplier.findFirst as jest.Mock).mockResolvedValue({id:'another'});
 expect((await POST(request())).status).toBe(409);
 expect(prisma.supplier.update).not.toHaveBeenCalled();
});
it('returns a conflict rather than rewriting an application that was reviewed during editing',async()=>{
 (prisma.user.findUnique as jest.Mock).mockResolvedValue({id:'customer',role:'supplier',supplierId:'own-supplier',isBanned:false});
 (prisma.supplier.findUnique as jest.Mock).mockResolvedValue({id:'own-supplier',applicationStatus:'pending',reviewVersion:2});
 (prisma.supplier.update as jest.Mock).mockRejectedValueOnce({code:'P2025'});
 expect((await POST(request())).status).toBe(409);
 expect(prisma.notification.createMany).not.toHaveBeenCalled();
});

it('rejects an equivalent legacy number on a different business',async()=>{(prisma.supplier.findMany as jest.Mock).mockResolvedValue([{id:'other',phone:'077 123 4567'}]);expect((await POST(request({...body,phone:'+94771234567'}))).status).toBe(409);expect(prisma.supplier.create).not.toHaveBeenCalled();});

it('queues a receipt for the verified account rather than the submitted business contact',async()=>{(prisma.user.findUnique as jest.Mock).mockResolvedValue({id:'customer',role:'customer',supplierId:null,isBanned:false,email:'verified@example.invalid',isEmailVerified:true});expect((await POST(request())).status).toBe(201);expect(prisma.emailOutbox.upsert).toHaveBeenCalledWith(expect.objectContaining({where:{dedupeKey:'business-submitted:new-supplier:customer'},create:expect.objectContaining({recipient:'verified@example.invalid'})}));});

describe('revising a rejected business application', () => {
  beforeEach(() => {
    (prisma.user.findUnique as jest.Mock).mockResolvedValue({
      id: 'customer', role: 'supplier', supplierId: 'own-supplier', isBanned: false,
    });
    (prisma.supplier.findUnique as jest.Mock).mockResolvedValue({
      id: 'own-supplier', applicationStatus: 'rejected', reviewVersion: 4,
    });
  });

  it.each([undefined, 3])('blocks missing or stale review version %s', async reviewVersion => {
    expect((await POST(request({ ...body, reviewVersion }))).status).toBe(409);
    expect(prisma.supplier.update).not.toHaveBeenCalled();
  });

  it('keeps the original supplier private and sends it back for review', async () => {
    (prisma.supplier.update as jest.Mock).mockResolvedValue({
      id: 'own-supplier', name: body.companyName, applicationStatus: 'pending',
      reviewNotes: 'Private evidence', reviewVersion: 5,
    });
    const response = await POST(request({ ...body, reviewVersion: 4 }));
    expect(response.status).toBe(200);
    expect(prisma.supplier.update).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: 'own-supplier', applicationStatus: 'rejected', reviewVersion: 4 },
      data: expect.objectContaining({
        applicationStatus: 'pending', status: 'inactive', makerPublished: false,
        applicantFeedback: null, reviewVersion: { increment: 1 },
      }),
    }));
    expect((await response.json()).supplier).not.toHaveProperty('reviewNotes');
    expect(prisma.supplier.create).not.toHaveBeenCalled();
    expect(prisma.notification.createMany).toHaveBeenCalled();
  });
});
