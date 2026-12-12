import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { WishlistProvider, useWishlist } from '@/contexts/WishlistContext';
import { authenticatedApiFetch } from '@/lib/api/authenticated-fetch';
import type { Product } from '@/models/product';
import { toast } from 'sonner';

jest.mock('next/navigation', () => ({
  usePathname: () => '/wishlist',
}));

jest.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ user: { _id: 'user-1' } }),
}));

jest.mock('@/lib/api/authenticated-fetch', () => ({
  authenticatedApiFetch: jest.fn(),
}));

jest.mock('sonner', () => ({
  toast: {
    success: jest.fn(),
    error: jest.fn(),
  },
}));

const mockApiFetch = authenticatedApiFetch as jest.MockedFunction<typeof authenticatedApiFetch>;
const mockToast = toast as unknown as { success: jest.Mock; error: jest.Mock };

function response(body: unknown, ok = true): Response {
  return { ok, json: async () => body } as unknown as Response;
}

function product(id: string): Product {
  return { _id: id, sku: id, name: `Product ${id}` } as Product;
}

const wrapper = ({ children }: { children: ReactNode }) => (
  <WishlistProvider>{children}</WishlistProvider>
);

let serverItems: Product[];

function installSuccessfulApi() {
  mockApiFetch.mockImplementation(async (path: string, init: RequestInit = {}) => {
    const method = init.method || 'GET';

    if (method === 'GET' && path.startsWith('/api/wishlist?')) {
      return response({ success: true, data: serverItems });
    }

    if (method === 'POST' && path === '/api/wishlist') {
      const body = JSON.parse(String(init.body)) as { userId: string; productId: string };
      if (!serverItems.some((item) => item._id === body.productId)) {
        serverItems.push(product(body.productId));
      }
      return response({ success: true });
    }

    if (method === 'DELETE' && path.startsWith('/api/wishlist/')) {
      const productId = decodeURIComponent(path.split('/api/wishlist/')[1].split('?')[0]);
      serverItems = serverItems.filter((item) => item._id !== productId);
      return response({ success: true });
    }

    throw new Error(`Unexpected wishlist request: ${method} ${path}`);
  });
}

describe('WishlistContext', () => {
  beforeEach(() => {
    mockApiFetch.mockReset();
    mockToast.success.mockReset();
    mockToast.error.mockReset();
    serverItems = [product('product-1')];
    installSuccessfulApi();
  });

  it('loads the saved products and answers isInWishlist from them', async () => {
    const { result } = renderHook(() => useWishlist(), { wrapper });

    await waitFor(() => expect(result.current.wishlistItems).toHaveLength(1));

    expect(mockApiFetch).toHaveBeenCalledWith('/api/wishlist?userId=user-1');
    expect(result.current.isInWishlist('product-1')).toBe(true);
    expect(result.current.isInWishlist('product-2')).toBe(false);
    expect(result.current.loading).toBe(false);
    expect(result.current.error).toBeNull();
  });

  it('adds a product, posts the signed-in user and product ids, and toasts success', async () => {
    const { result } = renderHook(() => useWishlist(), { wrapper });
    await waitFor(() => expect(result.current.isInWishlist('product-1')).toBe(true));

    await act(async () => {
      await result.current.addToWishlist(product('product-2'));
    });

    await waitFor(() => expect(result.current.isInWishlist('product-2')).toBe(true));
    expect(mockApiFetch).toHaveBeenCalledWith(
      '/api/wishlist',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ userId: 'user-1', productId: 'product-2' }),
      }),
    );
    expect(mockToast.success).toHaveBeenCalledWith('Added to wishlist');
  });

  it('removes a product optimistically through the user-scoped delete endpoint', async () => {
    const { result } = renderHook(() => useWishlist(), { wrapper });
    await waitFor(() => expect(result.current.isInWishlist('product-1')).toBe(true));

    await act(async () => {
      await result.current.removeFromWishlist('product-1');
    });

    await waitFor(() => expect(result.current.isInWishlist('product-1')).toBe(false));
    expect(mockApiFetch).toHaveBeenCalledWith(
      '/api/wishlist/product-1?userId=user-1',
      expect.objectContaining({ method: 'DELETE' }),
    );
    expect(mockToast.success).toHaveBeenCalledWith('Removed from wishlist');
  });

  it('rolls back an optimistic save and reports the server error when saving fails', async () => {
    mockApiFetch.mockImplementation(async (path: string, init: RequestInit = {}) => {
      const method = init.method || 'GET';
      if (method === 'GET' && path.startsWith('/api/wishlist?')) {
        return response({ success: true, data: serverItems });
      }
      return response({ success: false, error: 'Could not save this product' }, false);
    });

    const { result } = renderHook(() => useWishlist(), { wrapper });
    await waitFor(() => expect(result.current.isInWishlist('product-1')).toBe(true));

    await act(async () => {
      await result.current.addToWishlist(product('product-2'));
    });

    await waitFor(() => expect(result.current.isInWishlist('product-2')).toBe(false));
    expect(mockToast.error).toHaveBeenCalledWith('Could not save this product');
    expect(mockToast.success).not.toHaveBeenCalled();
  });
});
