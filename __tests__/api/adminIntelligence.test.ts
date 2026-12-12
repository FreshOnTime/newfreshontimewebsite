jest.mock('next/server', () => jest.requireActual('next/server'));
import type { NextRequest } from 'next/server';
import { GET } from '@/app/api/admin/intelligence/route';
import { getOperationsIntelligence } from '@/lib/intelligence/operations';

jest.mock('@/lib/auth', () => ({ requireAdmin: (handler: unknown) => handler }));
jest.mock('@/lib/intelligence/operations', () => ({ getOperationsIntelligence: jest.fn() }));

const mockGetOperationsIntelligence = getOperationsIntelligence as jest.Mock;
const request = {} as unknown as NextRequest;
const intelligence = {
  generatedAt: '2026-12-12T05:00:00.000Z',
  summary: { trackedSkus: 2, stockoutRisk: 1, lowStockRisk: 0, recommendedUnits: 30, suppliersTracked: 1 },
  forecasts: [
    {
      productId: 'product-1',
      sku: 'TOM-1',
      name: 'Tomatoes',
      supplier: 'Harbour Greens',
      stockQty: 0,
      minStockLevel: 5,
      units7d: 12,
      units30d: 40,
      forecastNext7d: 14,
      recommendedReorder: 30,
      stockCoverDays: 0,
      risk: 'stockout',
    },
  ],
  suppliers: [
    {
      supplierId: 'supplier-1',
      supplier: 'Harbour Greens',
      activeSkus: 1,
      outOfStockSkus: 1,
      lowStockSkus: 0,
      unitsSold30d: 40,
      revenue30d: 2000,
      availabilityRate: 0,
    },
  ],
};

beforeEach(() => {
  jest.resetAllMocks();
  mockGetOperationsIntelligence.mockResolvedValue(intelligence);
});

describe('Admin operations intelligence route', () => {
  it('returns the computed intelligence payload with private caching', async () => {
    const response = await GET(request);
    expect(response.status).toBe(200);
    expect(response.headers.get('Cache-Control')).toBe('private, no-store');
    expect(await response.json()).toEqual({ success: true, data: intelligence });
    expect(mockGetOperationsIntelligence).toHaveBeenCalledTimes(1);
  });

  it('returns a generic failure without leaking the intelligence error', async () => {
    mockGetOperationsIntelligence.mockRejectedValue(new Error('analytics database unavailable'));
    const response = await GET(request);
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: 'Failed to build operations intelligence' });
  });
});
