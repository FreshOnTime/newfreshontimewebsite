const mockPrisma = {
  blog: { findMany: jest.fn(), findFirst: jest.fn() },
  product: { findMany: jest.fn() },
};

jest.mock('server-only', () => ({}), { virtual: true });
jest.mock('@/lib/prisma', () => ({ __esModule: true, default: mockPrisma }));

import { getPublishedCollectionBySlug, listPublishedCollections } from '@/lib/collectionService';
import { productCardSelect } from '@/lib/productSerializer';

const content = JSON.stringify({
  eyebrow: 'Weekend table',
  story: 'A story about brunch.',
  occasion: 'Brunch',
  themeTags: ['brunch', 'family'],
  productIds: ['product-2', 'product-1'],
});
const collectionRow = {
  id: 'collection-1',
  title: 'Weekend brunch',
  slug: 'weekend-brunch',
  excerpt: 'Three tables worth of brunch.',
  content,
  featuredImage: { url: 'https://cdn.example.com/table.jpg', alt: 'Table' },
  publishedAt: new Date('2026-12-01T10:00:00.000Z'),
  metaTitle: null,
  metaDescription: null,
};

beforeEach(() => {
  jest.clearAllMocks();
});

it('queries published collections, filters invalid content and clamps the limit', async () => {
  mockPrisma.blog.findMany.mockResolvedValue([
    collectionRow,
    { ...collectionRow, id: 'collection-2', slug: 'broken', content: '{not json' },
  ]);

  const summaries = await listPublishedCollections(0);

  expect(mockPrisma.blog.findMany).toHaveBeenCalledWith({
    where: { category: 'collection', published: true, isDeleted: false },
    select: expect.objectContaining({
      id: true,
      title: true,
      slug: true,
      content: true,
      featuredImage: true,
      publishedAt: true,
    }),
    orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }],
    take: 1,
  });
  expect(summaries).toEqual([
    {
      id: 'collection-1',
      title: 'Weekend brunch',
      slug: 'weekend-brunch',
      excerpt: 'Three tables worth of brunch.',
      featuredImage: { url: 'https://cdn.example.com/table.jpg', alt: 'Table' },
      eyebrow: 'Weekend table',
      occasion: 'Brunch',
      themeTags: ['brunch', 'family'],
      productCount: 2,
      publishedAt: '2026-12-01T10:00:00.000Z',
    },
  ]);

  mockPrisma.blog.findMany.mockResolvedValue([]);
  await listPublishedCollections(100);
  expect(mockPrisma.blog.findMany).toHaveBeenLastCalledWith(
    expect.objectContaining({ take: 60 }),
  );
});

it('returns null without loading products when the collection is missing', async () => {
  mockPrisma.blog.findFirst.mockResolvedValue(null);

  await expect(getPublishedCollectionBySlug('missing')).resolves.toBeNull();
  expect(mockPrisma.blog.findFirst).toHaveBeenCalledWith({
    where: { slug: 'missing', category: 'collection', published: true, isDeleted: false },
    select: expect.any(Object),
  });
  expect(mockPrisma.product.findMany).not.toHaveBeenCalled();
});

it('returns null without loading products when stored content is invalid', async () => {
  mockPrisma.blog.findFirst.mockResolvedValue({
    ...collectionRow,
    content: JSON.stringify({ productIds: [] }),
  });

  await expect(getPublishedCollectionBySlug('weekend-brunch')).resolves.toBeNull();
  expect(mockPrisma.product.findMany).not.toHaveBeenCalled();
});

it('loads published products in collection order and omits missing ones', async () => {
  mockPrisma.blog.findFirst.mockResolvedValue({
    ...collectionRow,
    content: JSON.stringify({
      eyebrow: 'Weekend table',
      story: 'A story about brunch.',
      occasion: 'Brunch',
      themeTags: ['brunch'],
      productIds: ['product-2', 'product-1', 'missing'],
    }),
    metaTitle: 'Brunch guide',
    metaDescription: 'Our brunch guide',
  });
  const firstProduct = {
    id: 'product-1',
    name: 'Tea',
    sku: 'T-1',
    description: '',
    price: 10,
    discountPercentage: 0,
    stockQty: 5,
    image: '/tea.png',
    images: [],
    isBundle: false,
  };
  const secondProduct = {
    id: 'product-2',
    name: 'Cake',
    sku: 'C-1',
    description: 'Slice',
    price: 6,
    discountPercentage: 10,
    stockQty: 0,
    image: null,
    images: ['/cake.png'],
    isBundle: false,
  };
  mockPrisma.product.findMany.mockResolvedValue([firstProduct, secondProduct]);

  const detail = await getPublishedCollectionBySlug('weekend-brunch');

  expect(mockPrisma.product.findMany).toHaveBeenCalledWith({
    where: { id: { in: ['product-2', 'product-1', 'missing'] }, archived: false },
    select: productCardSelect,
  });
  expect(detail).not.toBeNull();
  expect(detail?.products.map((product) => product._id)).toEqual(['product-2', 'product-1']);
  expect(detail?.products[0]).toMatchObject({
    _id: 'product-2',
    name: 'Cake',
    image: { url: '/cake.png' },
    isOutOfStock: true,
  });
  expect(detail).toMatchObject({
    id: 'collection-1',
    story: 'A story about brunch.',
    productCount: 3,
    metaTitle: 'Brunch guide',
    metaDescription: 'Our brunch guide',
  });
});
