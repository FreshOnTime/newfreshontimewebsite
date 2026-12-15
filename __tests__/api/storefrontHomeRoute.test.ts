import { NextResponse } from 'next/server';
import { GET } from '@/app/api/storefront/home/route';
import { loadStorefrontHome } from '@/lib/storefrontData';

jest.mock('@/lib/storefrontData', () => ({ loadStorefrontHome: jest.fn() }));

const loadHome = loadStorefrontHome as jest.Mock;

beforeEach(() => {
  jest.clearAllMocks();
});

describe('GET storefront home', () => {
  it('returns the homepage payload with a shared-cache policy', async () => {
    const payload = {
      products: [{ id: 'product-1', name: 'Tomatoes' }],
      categories: [{ _id: 'category-1', name: 'Produce', slug: 'produce' }],
    };
    loadHome.mockResolvedValue(payload);

    const response = await GET();
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(payload);

    const init = (NextResponse.json as jest.Mock).mock.calls[0][1];
    expect(init).toMatchObject({
      headers: { 'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600' },
    });
  });

  it('returns an explicit empty selection when the homepage query fails', async () => {
    const log = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    try {
      loadHome.mockRejectedValue(new Error('database unavailable'));
      const response = await GET();
      expect(response.status).toBe(500);
      expect(await response.json()).toEqual({ products: [], categories: [] });
    } finally {
      log.mockRestore();
    }
  });
});
