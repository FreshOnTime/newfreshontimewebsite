import { NextResponse } from 'next/server';
import { GET } from '@/app/api/collections/[slug]/route';
import { getPublishedCollectionBySlug } from '@/lib/collectionService';

jest.mock('@/lib/collectionService', () => ({ getPublishedCollectionBySlug: jest.fn() }));

const lookup = getPublishedCollectionBySlug as jest.Mock;
const context = { params: Promise.resolve({ slug: 'weekend-table' }) };
const collection = {
  id: 'collection-1',
  title: 'A weekend table',
  slug: 'weekend-table',
  excerpt: 'Slow food for a long lunch.',
  products: [{ id: 'p1', name: 'Tomatoes' }],
};

describe('GET /api/collections/[slug]', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('returns 404 when no published collection matches the slug', async () => {
    lookup.mockResolvedValue(null);

    const response = await GET(new Request('https://freshpick.lk/api/collections/weekend-table'), context);

    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ error: 'Collection not found' });
    expect(lookup).toHaveBeenCalledWith('weekend-table');
  });

  it('returns the collection with a CDN cache policy for published slugs', async () => {
    lookup.mockResolvedValue(collection);

    const response = await GET(new Request('https://freshpick.lk/api/collections/weekend-table'), context);

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ collection });
    const init = (NextResponse.json as unknown as jest.Mock).mock.calls[0][1];
    expect(init).toMatchObject({
      headers: { 'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300' },
    });
  });

  it('returns 500 when the collection service fails', async () => {
    lookup.mockRejectedValue(new Error('database unavailable'));

    const response = await GET(new Request('https://freshpick.lk/api/collections/weekend-table'), context);

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: 'Failed to fetch collection' });
  });
});
