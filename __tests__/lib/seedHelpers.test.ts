const mockPrisma = {
  supplier: { upsert: jest.fn() },
  category: { upsert: jest.fn() },
  product: { upsert: jest.fn() },
};

jest.mock('@prisma/client', () => ({
  PrismaClient: jest.fn(() => mockPrisma),
}));

import { seedDatabase } from '@/lib/seed';

const categorySlugs = [
  'fresh-produce',
  'dairy-eggs',
  'meat-seafood',
  'pantry-staples',
  'bakery',
  'frozen-foods',
  'beverages',
  'snacks',
];

let logSpy: jest.SpyInstance;

beforeEach(() => {
  jest.clearAllMocks();
  mockPrisma.supplier.upsert.mockResolvedValue({ id: 'supplier-1' });
  mockPrisma.category.upsert.mockImplementation(
    async (args: { where: { slug: string } }) => ({
      id: `category-${args.where.slug}`,
      slug: args.where.slug,
    })
  );
  mockPrisma.product.upsert.mockResolvedValue({});
  logSpy = jest.spyOn(console, 'log').mockImplementation(() => {});
});

afterEach(() => {
  logSpy.mockRestore();
});

describe('seedDatabase', () => {
  it('upserts the seed supplier, categories and products and reports counts', async () => {
    const result = await seedDatabase();

    expect(result).toEqual({
      success: true,
      message: 'Database seeded successfully',
      data: { categories: 8, products: 10 },
    });

    expect(mockPrisma.supplier.upsert).toHaveBeenCalledTimes(1);
    expect(mockPrisma.supplier.upsert).toHaveBeenCalledWith({
      where: { email: 'seed@freshpick.lk' },
      update: {},
      create: expect.objectContaining({
        name: 'Seed Supplier',
        contactName: 'Seed Admin',
        email: 'seed@freshpick.lk',
        status: 'active',
      }),
    });

    expect(mockPrisma.category.upsert).toHaveBeenCalledTimes(8);
    mockPrisma.category.upsert.mock.calls.forEach(([args], index) => {
      expect(args.where).toEqual({ slug: categorySlugs[index] });
      expect(args.create).toEqual(args.update);
      expect(args.create).toMatchObject({
        slug: categorySlugs[index],
        isActive: true,
        sortOrder: index + 1,
      });
    });

    expect(mockPrisma.product.upsert).toHaveBeenCalledTimes(10);
    expect(logSpy).toHaveBeenCalledWith('Database seeding completed successfully.');
  });

  it('builds stable SKUs, slugs, pricing and relational ids for each product', async () => {
    await seedDatabase();

    const calls = mockPrisma.product.upsert.mock.calls;
    const first = calls[0][0];

    expect(first.where).toEqual({ sku: 'SKU-ORGANIC-BANANAS' });
    expect(first.update).toEqual({ price: 280, stockQty: 100, archived: false });
    expect(first.create).toEqual({
      name: 'Organic Bananas (Standard)',
      sku: 'SKU-ORGANIC-BANANAS',
      slug: 'organic-bananas-standard',
      description: 'Organic Bananas - locally sourced.',
      price: 280,
      costPrice: 224,
      categoryId: 'category-fresh-produce',
      supplierId: 'supplier-1',
      stockQty: 100,
      minStockLevel: 5,
      image: '/banana.avif',
      images: ['/banana.avif'],
      tags: ['organic', 'fruit'],
      attributes: {},
      archived: false,
    });

    const eggs = calls.find(([args]) => args.where.sku === 'SKU-EGGS-10');
    expect(eggs).toBeDefined();
    expect(eggs![0].create.name).toBe('Eggs (10) (Standard)');
    expect(eggs![0].create.categoryId).toBe('category-dairy-eggs');
    expect(eggs![0].create.costPrice).toBe(560);

    for (const [args] of calls) {
      expect(args.create.price).toBe(args.update.price);
      expect(args.create.stockQty).toBe(100);
      expect(args.update.archived).toBe(false);
      expect(args.create.categoryId).toMatch(/^category-/);
      expect(args.create.supplierId).toBe('supplier-1');
      expect(args.create.images).toEqual([args.create.image]);
    }
  });

  it('is repeatable: a second run reuses the same upsert keys without duplicating rows', async () => {
    await seedDatabase();
    await seedDatabase();

    expect(mockPrisma.supplier.upsert).toHaveBeenCalledTimes(2);
    expect(mockPrisma.category.upsert).toHaveBeenCalledTimes(16);
    expect(mockPrisma.product.upsert).toHaveBeenCalledTimes(20);

    const categoryCalls = mockPrisma.category.upsert.mock.calls;
    const uniqueCategorySlugs = new Set(categoryCalls.map(([args]) => args.where.slug));
    expect(uniqueCategorySlugs.size).toBe(8);

    const productCalls = mockPrisma.product.upsert.mock.calls;
    const uniqueSkus = new Set(productCalls.map(([args]) => args.where.sku));
    expect(uniqueSkus.size).toBe(10);
    expect(productCalls.slice(10)).toEqual(productCalls.slice(0, 10));
  });

  it('propagates a supplier failure before attempting catalog rows', async () => {
    mockPrisma.supplier.upsert.mockRejectedValue(new Error('database unavailable'));

    await expect(seedDatabase()).rejects.toThrow('database unavailable');

    expect(mockPrisma.category.upsert).not.toHaveBeenCalled();
    expect(mockPrisma.product.upsert).not.toHaveBeenCalled();
  });
});
