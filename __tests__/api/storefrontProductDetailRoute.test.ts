import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { GET } from '@/app/api/storefront/products/[id]/route';
import { loadStorefrontProduct } from '@/lib/storefrontProducts';

jest.mock('@/lib/storefrontProducts', () => ({ loadStorefrontProduct: jest.fn() }));

const loadProduct = loadStorefrontProduct as jest.Mock;
const context = (id: string) => ({ params: Promise.resolve({ id }) });

beforeEach(() => {
  jest.clearAllMocks();
});

describe('GET storefront product detail', () => {
  it('returns a 404 for an unknown or archived product', async () => {
    loadProduct.mockResolvedValue(null);
    const response = await GET({} as NextRequest, context('missing-product'));
    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ error: 'Product not found' });
    expect(loadProduct).toHaveBeenCalledWith('missing-product');
  });

  it('returns the product with a shared-cache policy', async () => {
    const product = { id: 'product-1', name: 'Tomatoes', slug: 'tomatoes' };
    loadProduct.mockResolvedValue(product);

    const response = await GET({} as NextRequest, context('tomatoes'));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(product);

    const init = (NextResponse.json as jest.Mock).mock.calls[0][1];
    expect(init).toMatchObject({
      headers: { 'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600' },
    });
  });

  it('does not expose loader errors when the product query fails', async () => {
    const log = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    try {
      loadProduct.mockRejectedValue(new Error('connection refused'));
      const response = await GET({} as NextRequest, context('tomatoes'));
      expect(response.status).toBe(500);
      expect(await response.json()).toEqual({ error: 'Unable to load product' });
    } finally {
      log.mockRestore();
    }
  });
});
