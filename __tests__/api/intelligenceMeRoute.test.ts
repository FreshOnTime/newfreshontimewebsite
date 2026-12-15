import type { NextRequest } from 'next/server';
import { GET, POST } from '@/app/api/intelligence/me/route';
import prisma from '@/lib/prisma';
import { getIntelligenceOverview, getSmartBasket } from '@/lib/intelligence/tasteGraph';
import { bagTotal } from '@/lib/bagSerializer';

jest.mock('@/lib/auth', () => ({ requireAuth: (handler: unknown) => handler }));
jest.mock('@/lib/prisma', () => ({
  __esModule: true,
  default: {
    bag: { findFirst: jest.fn(), create: jest.fn(), findUnique: jest.fn() },
    bagItem: { findUnique: jest.fn(), upsert: jest.fn(), findMany: jest.fn() },
    product: { findMany: jest.fn() },
    $transaction: jest.fn(),
  },
}));
jest.mock('@/lib/intelligence/tasteGraph', () => ({
  getIntelligenceOverview: jest.fn(),
  getSmartBasket: jest.fn(),
}));
jest.mock('@/lib/bagSerializer', () => ({
  BAG_INCLUDE: {},
  bagTotal: jest.fn((items: Array<{ price: number; quantity: number }>) => (
    items.reduce((sum, item) => sum + item.price * item.quantity, 0)
  )),
  serializeBag: jest.fn((bag: { id: string }) => ({ _id: bag.id })),
}));
jest.mock('@/lib/commercePricing', () => ({
  productUnitPrice: (product: { price: unknown }) => Number(product.price),
}));

const db = prisma as unknown as {
  bag: { findFirst: jest.Mock; create: jest.Mock; findUnique: jest.Mock };
  bagItem: { findUnique: jest.Mock; upsert: jest.Mock; findMany: jest.Mock };
  product: { findMany: jest.Mock };
  $transaction: jest.Mock;
};
const overview = {
  taste: { signalCount: 3, confidence: 0.72, topCategories: [], topTags: [], generatedAt: '2026-12-01T00:00:00.000Z' },
  recommendations: [{ product: { _id: 'product-1' }, score: 0.9, reason: 'You buy this often' }],
};

function request(body?: unknown) {
  return {
    user: { userId: 'customer-1' },
    headers: new Headers(),
    json: async () => body,
  } as unknown as NextRequest;
}

beforeEach(() => {
  jest.clearAllMocks();
});

describe('GET /api/intelligence/me', () => {
  it('returns the customer taste profile and recommendations', async () => {
    (getIntelligenceOverview as jest.Mock).mockResolvedValue(overview);

    const response = await GET(request());
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toEqual({ success: true, data: overview });
    expect(getIntelligenceOverview).toHaveBeenCalledWith('customer-1');
  });

  it('removes recommendations and confidence when the customer has no signals', async () => {
    (getIntelligenceOverview as jest.Mock).mockResolvedValue({
      ...overview,
      taste: { ...overview.taste, signalCount: 0, confidence: 0.8 },
    });

    const body = await (await GET(request())).json();

    expect(body.data.taste.confidence).toBe(0);
    expect(body.data.recommendations).toEqual([]);
  });
});

describe('POST /api/intelligence/me', () => {
  it('does not create an empty bag when nothing is due', async () => {
    (getSmartBasket as jest.Mock).mockResolvedValue([]);

    const response = await POST(request({ productIds: ['product-1'] }));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ success: true, added: 0, message: 'Nothing is due yet.' });
    expect(db.bag.findFirst).not.toHaveBeenCalled();
    expect(db.$transaction).not.toHaveBeenCalled();
  });

  it('adds only due, in-stock products and recalculates the bag total', async () => {
    (getSmartBasket as jest.Mock).mockResolvedValue([{ product: { _id: 'product-1' } }]);
    db.bag.findFirst.mockResolvedValue(null);
    db.bag.create.mockResolvedValue({ id: 'bag-1' });
    db.product.findMany.mockResolvedValue([
      { id: 'product-1', price: '100', discountPercentage: 0, stockQty: 5 },
    ]);
    const tx = {
      $queryRaw: jest.fn().mockResolvedValue([{ id: 'bag-1' }]),
      bagItem: {
        findUnique: jest.fn().mockResolvedValue(null),
        upsert: jest.fn().mockResolvedValue({}),
        findMany: jest.fn().mockResolvedValue([{ price: '100', quantity: 1 }]),
      },
      bag: { update: jest.fn().mockResolvedValue({}) },
    };
    db.$transaction.mockImplementation(async (callback: (client: typeof tx) => unknown) => callback(tx));
    db.bag.findUnique.mockResolvedValue({
      id: 'bag-1', name: 'Smart Basket', description: '', tags: [], items: [],
      isActive: true, createdAt: new Date(), updatedAt: new Date(),
    });

    const response = await POST(request({ productIds: ['product-1'] }));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toMatchObject({ success: true, added: 1, bagId: 'bag-1', data: { _id: 'bag-1' } });
    expect(tx.bagItem.upsert).toHaveBeenCalledWith({
      where: { bagId_productId: { bagId: 'bag-1', productId: 'product-1' } },
      update: { quantity: 1, price: 100 },
      create: { bagId: 'bag-1', productId: 'product-1', quantity: 1, price: '100' },
    });
    expect(tx.bag.update).toHaveBeenCalledWith({
      where: { id: 'bag-1' },
      data: { totalAmount: 100 },
    });
    expect(bagTotal).toHaveBeenCalled();
  });
});
