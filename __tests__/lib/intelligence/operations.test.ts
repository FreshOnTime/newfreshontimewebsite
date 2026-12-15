jest.mock('server-only', () => ({}), { virtual: true });

const mockPrisma = {
  product: { findMany: jest.fn() },
  orderItem: { findMany: jest.fn() },
};
jest.mock('@/lib/prisma', () => ({ __esModule: true, default: mockPrisma }));

import { getOperationsIntelligence } from '@/lib/intelligence/operations';

const DAY = 86_400_000;
const NOW = Date.parse('2026-12-12T00:00:00.000Z');
const date = (daysAgo: number) => new Date(NOW - daysAgo * DAY);

beforeEach(() => {
  jest.clearAllMocks();
  jest.spyOn(Date, 'now').mockReturnValue(NOW);
});

afterEach(() => {
  jest.restoreAllMocks();
});

function primeDemand() {
  mockPrisma.product.findMany.mockResolvedValue([
    { id: 'p1', sku: 'OUT', name: 'Out of stock', stockQty: 0, minStockLevel: 0, supplierId: 's1', supplier: { id: 's1', name: 'Green Farm' } },
    { id: 'p2', sku: 'LOW', name: 'Low stock', stockQty: 2, minStockLevel: 3, supplierId: 's1', supplier: { id: 's1', name: 'Green Farm' } },
    { id: 'p3', sku: 'NOD', name: 'No demand', stockQty: 5, minStockLevel: 2, supplierId: 's2', supplier: { id: 's2', name: 'Harbour' } },
    { id: 'p4', sku: 'OK', name: 'Healthy', stockQty: 100, minStockLevel: 0, supplierId: 's2', supplier: { id: 's2', name: 'Harbour' } },
  ]);
  mockPrisma.orderItem.findMany.mockResolvedValue([
    { qty: 10, total: '1000', productId: 'p1', order: { createdAt: date(1) } },
    { qty: 10, total: '900', productId: 'p2', order: { createdAt: date(1) } },
    { qty: 3, total: '60', productId: 'p4', order: { createdAt: date(20) } },
  ]);
}

it('reads only live products and demand from the last 56 days', async () => {
  mockPrisma.product.findMany.mockResolvedValue([]);
  mockPrisma.orderItem.findMany.mockResolvedValue([]);

  const result = await getOperationsIntelligence();

  expect(mockPrisma.product.findMany).toHaveBeenCalledWith(expect.objectContaining({
    where: { archived: false },
    take: 1500,
  }));
  expect(mockPrisma.product.findMany.mock.calls[0][0].select.supplier).toEqual({ select: { id: true, name: true } });
  expect(mockPrisma.orderItem.findMany).toHaveBeenCalledWith(expect.objectContaining({
    where: {
      order: {
        status: { in: ['confirmed', 'processing', 'shipped', 'delivered'] },
        createdAt: { gte: date(56) },
      },
    },
    take: 12000,
  }));
  expect(result.summary).toEqual({
    trackedSkus: 0,
    stockoutRisk: 0,
    lowStockRisk: 0,
    recommendedUnits: 0,
    suppliersTracked: 0,
  });
  expect(result.generatedAt).toBe(new Date(NOW).toISOString());
});

it('forecasts demand and ranks stockout risk before healthy and no-demand rows', async () => {
  primeDemand();

  const { forecasts, summary } = await getOperationsIntelligence();
  const byId = new Map(forecasts.map(row => [row.productId, row]));

  expect(byId.get('p1')).toMatchObject({
    units7d: 10,
    units30d: 10,
    forecastNext7d: 5,
    recommendedReorder: 7,
    stockCoverDays: 0,
    risk: 'stockout',
  });
  expect(byId.get('p2')).toMatchObject({
    forecastNext7d: 5,
    recommendedReorder: 8,
    stockCoverDays: 6,
    risk: 'low',
  });
  expect(byId.get('p3')).toMatchObject({
    units30d: 0,
    forecastNext7d: 0,
    recommendedReorder: 0,
    stockCoverDays: null,
    risk: 'no-demand',
  });
  expect(byId.get('p4')).toMatchObject({
    units7d: 0,
    units30d: 3,
    forecastNext7d: 0,
    stockCoverDays: 1000,
    risk: 'healthy',
  });
  expect(forecasts.map(row => row.productId)).toEqual(['p1', 'p2', 'p4', 'p3']);
  expect(summary).toEqual({
    trackedSkus: 4,
    stockoutRisk: 1,
    lowStockRisk: 1,
    recommendedUnits: 15,
    suppliersTracked: 2,
  });
});

it('summarizes supplier availability from their own active stock', async () => {
  primeDemand();

  const { suppliers } = await getOperationsIntelligence();

  expect(suppliers.map(supplier => supplier.supplierId)).toEqual(['s1', 's2']);
  expect(suppliers[0]).toMatchObject({
    activeSkus: 2,
    outOfStockSkus: 1,
    lowStockSkus: 1,
    unitsSold30d: 20,
    revenue30d: 1900,
    availabilityRate: 50,
  });
  expect(suppliers[1]).toMatchObject({
    activeSkus: 2,
    outOfStockSkus: 0,
    lowStockSkus: 0,
    unitsSold30d: 3,
    revenue30d: 60,
    availabilityRate: 100,
  });
});
