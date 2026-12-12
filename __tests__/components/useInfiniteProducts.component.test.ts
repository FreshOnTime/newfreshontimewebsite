import { act, renderHook, waitFor } from '@testing-library/react';
import { useInfiniteProducts } from '@/lib/hooks/useInfiniteProducts';
import type { Product } from '@/models/product';

const originalFetch = global.fetch;
const mockFetch = jest.fn();

function response(body: unknown, ok = true): Response {
  return { ok, json: async () => body } as unknown as Response;
}

function product(sku: string): Product {
  return { sku, name: sku } as Product;
}

function productsPage(skus: string[]) {
  return response({ data: { products: skus.map(product) } });
}

describe('useInfiniteProducts', () => {
  beforeEach(() => {
    mockFetch.mockReset();
    global.fetch = mockFetch as unknown as typeof fetch;
  });

  afterAll(() => {
    global.fetch = originalFetch;
  });

  it('exposes the loading state and replaces products with the first page', async () => {
    let release = () => {};
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });

    mockFetch.mockImplementation(async () => {
      await gate;
      return productsPage(['a', 'b']);
    });

    const { result } = renderHook(() => useInfiniteProducts({ limit: 2 }));

    expect(result.current.isLoading).toBe(true);
    expect(result.current.products).toEqual([]);
    expect(mockFetch).toHaveBeenCalledWith('/api/products?limit=2&page=1');

    await act(async () => {
      release();
      await Promise.resolve();
    });

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.products.map((item) => item.sku)).toEqual(['a', 'b']);
    expect(result.current.hasMore).toBe(true);
    expect(result.current.error).toBeNull();
  });

  it('appends the next page, deduplicates by SKU, and stops when a short page arrives', async () => {
    mockFetch.mockImplementation(async (url: RequestInfo | URL) => {
      const page = new URL(String(url), 'http://localhost').searchParams.get('page');
      return page === '2' ? productsPage(['c']) : productsPage(['a', 'b']);
    });

    const { result } = renderHook(() =>
      useInfiniteProducts({ initialProducts: [product('seed')], limit: 2 }),
    );

    await waitFor(() =>
      expect(result.current.products.map((item) => item.sku)).toEqual(['a', 'b']),
    );

    await act(async () => {
      result.current.loadMore();
    });

    await waitFor(() =>
      expect(result.current.products.map((item) => item.sku)).toEqual(['a', 'b', 'c']),
    );
    expect(result.current.hasMore).toBe(false);
    expect(result.current.isLoadingMore).toBe(false);
    expect(mockFetch).toHaveBeenCalledWith('/api/products?limit=2&page=2');
  });

  it('reports an error and stops loading when the request is unsuccessful', async () => {
    mockFetch.mockResolvedValue(response({ error: 'unavailable' }, false));

    const { result } = renderHook(() => useInfiniteProducts({ limit: 3 }));

    await waitFor(() => expect(result.current.error).toBe('Failed to fetch products'));
    expect(result.current.isLoading).toBe(false);
    expect(result.current.isLoadingMore).toBe(false);
    expect(result.current.products).toEqual([]);
  });

  it('builds the query string from the category and search options', async () => {
    mockFetch.mockResolvedValue(productsPage(['mango']));

    const { result } = renderHook(() =>
      useInfiniteProducts({
        initialProducts: [product('seed')],
        limit: 5,
        category: 'fruit',
        search: 'mango',
      }),
    );

    await waitFor(() =>
      expect(result.current.products.map((item) => item.sku)).toEqual(['mango']),
    );
    expect(mockFetch).toHaveBeenCalledWith(
      '/api/products?limit=5&page=1&category=fruit&search=mango',
    );
    expect(result.current.isLoading).toBe(false);
  });
});
