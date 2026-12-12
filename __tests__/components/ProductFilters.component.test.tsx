import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ProductsFilterBar from '@/components/products/ProductsFilterBar';
import { apiFetch } from '@/lib/api/client';

const mockPush = jest.fn();
const mockSearchParams = new URLSearchParams('');

jest.mock('next/navigation', () => ({
  useRouter: () => ({
    push: mockPush,
    replace: jest.fn(),
    refresh: jest.fn(),
    back: jest.fn(),
    prefetch: jest.fn(),
  }),
  usePathname: () => '/products',
  useSearchParams: () => mockSearchParams,
}));

jest.mock('@/lib/api/client', () => ({
  apiFetch: jest.fn(),
}));

const mockApiFetch = apiFetch as jest.MockedFunction<typeof apiFetch>;
const CATEGORY_CACHE_KEY = 'freshpick_filter_categories_v2';

function response(body: unknown): Response {
  return { ok: true, json: async () => body } as unknown as Response;
}

function resetSearchParams() {
  Array.from(mockSearchParams.keys()).forEach((key) => mockSearchParams.delete(key));
}

describe('ProductsFilterBar', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    localStorage.clear();
    resetSearchParams();
    mockApiFetch.mockResolvedValue(response({ data: [] }));
  });

  it('pushes the submitted search term into the product URL', async () => {
    const user = userEvent.setup();
    render(<ProductsFilterBar />);

    await user.type(screen.getByRole('textbox', { name: 'Search products' }), 'berries');
    await user.click(screen.getByRole('button', { name: 'Search' }));

    expect(mockPush).toHaveBeenCalledWith('/products?search=berries', { scroll: false });
  });

  it('renders a cached category chip and removes that filter when clicked', async () => {
    const user = userEvent.setup();
    mockSearchParams.set('categoryId', 'fruit');
    localStorage.setItem(
      CATEGORY_CACHE_KEY,
      JSON.stringify({
        timestamp: Date.now(),
        categories: [{ _id: 'fruit', name: 'Fruit' }],
      }),
    );

    render(<ProductsFilterBar />);

    const chip = await screen.findByRole('button', { name: 'Remove Fruit' });
    await user.click(chip);

    expect(mockPush).toHaveBeenCalledWith('/products', { scroll: false });
    expect(mockApiFetch).not.toHaveBeenCalled();
  });

  it('clears every applied filter and drops pagination', async () => {
    const user = userEvent.setup();
    mockSearchParams.set('search', 'berries');
    mockSearchParams.set('categoryId', 'fruit');
    mockSearchParams.set('inStock', 'true');
    mockSearchParams.set('minPrice', '100');
    mockSearchParams.set('maxPrice', '500');
    mockSearchParams.set('page', '2');

    render(<ProductsFilterBar />);
    await user.click(screen.getByRole('button', { name: 'Clear all' }));

    expect(mockPush).toHaveBeenCalledWith('/products', { scroll: false });
  });

  it('fetches categories when the cache is empty and stores them for reuse', async () => {
    mockApiFetch.mockResolvedValue(
      response({
        data: [
          { _id: 'fruit', name: 'Fruit' },
          { _id: 'vegetables', name: 'Vegetables' },
        ],
      }),
    );

    render(<ProductsFilterBar />);

    await waitFor(() => {
      expect(mockApiFetch).toHaveBeenCalledWith(
        '/api/categories',
        expect.objectContaining({ signal: expect.any(AbortSignal) }),
      );
    });

    await waitFor(() => {
      const stored = JSON.parse(localStorage.getItem(CATEGORY_CACHE_KEY) as string);
      expect(stored.categories).toEqual([
        { _id: 'fruit', name: 'Fruit' },
        { _id: 'vegetables', name: 'Vegetables' },
      ]);
      expect(typeof stored.timestamp).toBe('number');
    });
  });
});
