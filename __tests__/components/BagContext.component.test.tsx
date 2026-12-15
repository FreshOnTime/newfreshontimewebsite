import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { BagProvider, useBag } from '@/contexts/BagContext';
import { authenticatedApiFetch } from '@/lib/api/authenticated-fetch';
import type { Product } from '@/models/product';
import type { ApiBag } from '@/lib/normalizeBag';

jest.mock('next/navigation', () => ({
  usePathname: () => '/bags',
  useRouter: () => ({
    push: jest.fn(),
    replace: jest.fn(),
    refresh: jest.fn(),
    back: jest.fn(),
    prefetch: jest.fn(),
  }),
}));

jest.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ user: { _id: 'user-1' } }),
}));

jest.mock('@/lib/api/authenticated-fetch', () => ({
  authenticatedApiFetch: jest.fn(),
}));

const mockApiFetch = authenticatedApiFetch as jest.MockedFunction<typeof authenticatedApiFetch>;

function response(body: unknown, ok = true): Response {
  return { ok, json: async () => body } as unknown as Response;
}

function product(id: string, name = id): Product {
  return { _id: id, sku: id, name } as Product;
}

const wrapper = ({ children }: { children: ReactNode }) => <BagProvider>{children}</BagProvider>;

let serverBag: ApiBag;

describe('BagContext', () => {
  beforeEach(() => {
    mockApiFetch.mockReset();
    serverBag = {
      _id: 'bag-1',
      name: 'Weekly basket',
      tags: [],
      items: [
        {
          product: { _id: 'product-1', name: 'Mango', sku: 'mango', stockQty: 6 },
          quantity: 2,
          price: 100,
        },
      ],
    };

    mockApiFetch.mockImplementation(async (path: string, init: RequestInit = {}) => {
      const method = init.method || 'GET';

      if (path === '/api/bags' && method === 'GET') {
        return response({ success: true, data: [serverBag] });
      }

      if (path === '/api/bags/bag-1/items' && method === 'POST') {
        const body = JSON.parse(String(init.body)) as { productId: string; quantity: number };
        const existing = serverBag.items.find((item) => item.product?._id === body.productId);
        if (existing) {
          existing.quantity += body.quantity;
        } else {
          serverBag.items.push({
            product: {
              _id: body.productId,
              name: 'Avocado',
              sku: 'avocado',
              stockQty: 4,
            },
            quantity: body.quantity,
            price: 150,
          });
        }
        return response({ success: true, data: serverBag });
      }

      if (path.startsWith('/api/bags/bag-1/items?productId=') && method === 'DELETE') {
        const productId = new URL(path, 'http://localhost').searchParams.get('productId');
        serverBag.items = serverBag.items.filter((item) => item.product?._id !== productId);
        return response({ success: true, data: serverBag });
      }

      throw new Error(`Unexpected bag request: ${method} ${path}`);
    });
  });

  it('loads the signed-in account bag and totals items from the API price', async () => {
    const { result } = renderHook(() => useBag(), { wrapper });

    await waitFor(() => expect(result.current.bags).toHaveLength(1));

    expect(mockApiFetch).toHaveBeenCalledWith(
      '/api/bags',
      expect.objectContaining({ cache: 'no-store' }),
    );
    expect(result.current.currentBag?.id).toBe('bag-1');
    expect(result.current.currentBag?.items[0].product.price).toBe(100);
    expect(result.current.getTotalItems('bag-1')).toBe(2);
    expect(result.current.getTotalPrice('bag-1')).toBe(200);
    expect(result.current.loading).toBe(false);
    expect(result.current.error).toBeNull();
  });

  it('adds a product through the item endpoint and re-reads the bag to persist it', async () => {
    const { result } = renderHook(() => useBag(), { wrapper });
    await waitFor(() => expect(result.current.bags).toHaveLength(1));

    await act(async () => {
      await result.current.addToBag('bag-1', product('product-2', 'Avocado'), 3);
    });

    await waitFor(() => expect(result.current.getTotalItems('bag-1')).toBe(5));
    expect(result.current.getTotalPrice('bag-1')).toBe(650);
    expect(mockApiFetch).toHaveBeenCalledWith(
      '/api/bags/bag-1/items',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ productId: 'product-2', quantity: 3 }),
      }),
    );

    const bagReads = mockApiFetch.mock.calls.filter(
      ([path, init]) => path === '/api/bags' && !(init as RequestInit | undefined)?.method,
    );
    expect(bagReads.length).toBeGreaterThanOrEqual(2);
  });

  it('removes a product through the item endpoint and drops it from totals', async () => {
    const { result } = renderHook(() => useBag(), { wrapper });
    await waitFor(() => expect(result.current.bags).toHaveLength(1));

    await act(async () => {
      await result.current.removeFromBag('bag-1', 'product-1');
    });

    await waitFor(() => expect(result.current.getTotalItems('bag-1')).toBe(0));
    expect(result.current.currentBag?.items).toHaveLength(0);
    expect(mockApiFetch).toHaveBeenCalledWith(
      '/api/bags/bag-1/items?productId=product-1',
      expect.objectContaining({ method: 'DELETE' }),
    );
  });

  it('surfaces a bag-loading failure without exposing stale bags', async () => {
    mockApiFetch.mockResolvedValue(
      response({ success: false, error: 'Bag service unavailable' }, false),
    );

    const { result } = renderHook(() => useBag(), { wrapper });

    await waitFor(() => expect(result.current.error).toBe('Bag service unavailable'));
    expect(result.current.bags).toEqual([]);
    expect(result.current.loading).toBe(false);
  });
});
