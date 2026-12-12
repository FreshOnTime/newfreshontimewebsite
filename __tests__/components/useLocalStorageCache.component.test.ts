import { act, renderHook, waitFor } from '@testing-library/react';
import { useLocalStorageCache } from '@/lib/hooks/useLocalStorageCache';

const CACHE_KEY = 'cache_v1_products';

function cacheEntry(
  data: unknown,
  overrides: Partial<{ timestamp: number; ttl: number; version: string }> = {},
) {
  return {
    data,
    timestamp: Date.now(),
    ttl: 60_000,
    version: 'v1',
    ...overrides,
  };
}

function freshFetcher(data: string[] = ['fresh']) {
  return jest.fn(async (): Promise<string[]> => data);
}

describe('useLocalStorageCache', () => {
  beforeEach(() => {
    jest.restoreAllMocks();
    localStorage.clear();
  });

  it('reads a fresh cache entry and skips the fetcher', async () => {
    localStorage.setItem(CACHE_KEY, JSON.stringify(cacheEntry(['cached'])));
    const fetcher = freshFetcher();

    const { result } = renderHook(() =>
      useLocalStorageCache('products', fetcher, { ttl: 60_000 }),
    );

    await waitFor(() => expect(result.current.data).toEqual(['cached']));
    expect(result.current.isLoading).toBe(false);
    expect(fetcher).not.toHaveBeenCalled();
  });

  it('fetches and writes a timestamped, versioned entry with the custom TTL', async () => {
    const fetcher = freshFetcher(['fresh']);

    const { result } = renderHook(() =>
      useLocalStorageCache('products', fetcher, { ttl: 1_234 }),
    );

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.data).toEqual(['fresh']);
    expect(fetcher).toHaveBeenCalledTimes(1);

    const stored = JSON.parse(localStorage.getItem(CACHE_KEY) as string);
    expect(stored).toEqual(
      expect.objectContaining({
        data: ['fresh'],
        ttl: 1_234,
        version: 'v1',
      }),
    );
    expect(typeof stored.timestamp).toBe('number');
  });

  it('discards an expired entry and refetches', async () => {
    const removeItem = jest.spyOn(Storage.prototype, 'removeItem');
    localStorage.setItem(
      CACHE_KEY,
      JSON.stringify(cacheEntry(['stale'], { timestamp: Date.now() - 120_000, ttl: 60_000 })),
    );
    const fetcher = freshFetcher(['fresh']);

    const { result } = renderHook(() =>
      useLocalStorageCache('products', fetcher, { ttl: 60_000 }),
    );

    await waitFor(() => expect(result.current.data).toEqual(['fresh']));
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(removeItem).toHaveBeenCalledWith(CACHE_KEY);

    const stored = JSON.parse(localStorage.getItem(CACHE_KEY) as string);
    expect(stored.data).toEqual(['fresh']);
  });

  it('refreshes past a fresh cache entry and rewrites the stored value', async () => {
    localStorage.setItem(CACHE_KEY, JSON.stringify(cacheEntry(['cached'])));
    const fetcher = freshFetcher(['fresh']);

    const { result } = renderHook(() =>
      useLocalStorageCache('products', fetcher, { ttl: 60_000 }),
    );

    await waitFor(() => expect(result.current.data).toEqual(['cached']));
    expect(fetcher).not.toHaveBeenCalled();

    await act(async () => {
      await result.current.refresh();
    });

    expect(result.current.data).toEqual(['fresh']);
    expect(fetcher).toHaveBeenCalledTimes(1);
    const stored = JSON.parse(localStorage.getItem(CACHE_KEY) as string);
    expect(stored.data).toEqual(['fresh']);
  });

  it('clears the cache entry and resets the data when clearCache is called', async () => {
    localStorage.setItem(CACHE_KEY, JSON.stringify(cacheEntry(['cached'])));
    const fetcher = freshFetcher();

    const { result } = renderHook(() =>
      useLocalStorageCache('products', fetcher, { ttl: 60_000 }),
    );

    await waitFor(() => expect(result.current.data).toEqual(['cached']));

    act(() => {
      result.current.clearCache();
    });

    expect(result.current.data).toBeNull();
    expect(localStorage.getItem(CACHE_KEY)).toBeNull();
  });
});
