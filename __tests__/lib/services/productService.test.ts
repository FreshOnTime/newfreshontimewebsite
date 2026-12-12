const mockPrisma = {
  product: {
    findMany: jest.fn(),
    count: jest.fn(),
    findFirst: jest.fn(),
    findUnique: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  },
};

jest.mock('@/lib/prisma', () => ({ __esModule: true, default: mockPrisma }));

import { ProductService } from '@/lib/services/productService';
import { ValidationError } from '@/lib/utils/errors';

const service = new ProductService();
const productRow = {
  id: 'product-1',
  name: 'Green Tea',
  sku: 'GT-1',
  slug: 'green-tea',
  description: null,
  price: 12.5,
  costPrice: 5,
  discountPercentage: 0,
  categoryId: 'category-1',
  supplierId: 'supplier-1',
  stockQty: 10,
  minStockLevel: 5,
  image: null,
  images: [],
  tags: ['tea'],
  attributes: {},
  isFeatured: false,
  archived: false,
};

beforeEach(() => {
  jest.clearAllMocks();
});

it('rejects creation without a name, sku and price', async () => {
  await expect(service.createProduct({ name: 'Tea' })).rejects.toThrow(
    'name, sku, and price are required',
  );
  await expect(service.createProduct({ name: 'Tea', sku: 'T-1' })).rejects.toThrow(
    'name, sku, and price are required',
  );
  await expect(
    service.createProduct({ name: 'Tea', sku: 'T-1', price: null as unknown as number }),
  ).rejects.toBeInstanceOf(ValidationError);
  expect(mockPrisma.product.create).not.toHaveBeenCalled();
});

it('normalizes sku and slug and applies catalogue defaults on creation', async () => {
  mockPrisma.product.create.mockResolvedValue(productRow);

  const created = await service.createProduct({
    name: 'Green Tea',
    sku: ' gt-1 ',
    slug: ' Green Tea!! ',
    price: 12.5,
    tags: ['tea'],
  });

  expect(mockPrisma.product.create).toHaveBeenCalledWith({
    data: {
      name: 'Green Tea',
      sku: 'GT-1',
      slug: 'green-tea',
      description: null,
      price: 12.5,
      costPrice: 0,
      categoryId: null,
      supplierId: null,
      stockQty: 0,
      minStockLevel: 5,
      image: null,
      images: [],
      tags: ['tea'],
      attributes: {},
      isFeatured: false,
      archived: false,
    },
  });
  expect(created).toMatchObject({
    _id: 'product-1',
    price: 12.5,
    costPrice: 5,
    discountPercentage: 0,
  });
});

it('reports a missing product on update and archives products on delete', async () => {
  mockPrisma.product.update.mockRejectedValue(new Error('Record to update not found'));
  await expect(service.updateProduct('missing', { name: 'New name' })).rejects.toMatchObject({
    name: 'ValidationError',
    message: 'Product not found',
    statusCode: 400,
  });
  expect(mockPrisma.product.update).toHaveBeenCalledWith({
    where: { id: 'missing' },
    data: { name: 'New name' },
  });

  mockPrisma.product.update.mockResolvedValue({ ...productRow, archived: true });
  await service.deleteProduct('product-1');
  expect(mockPrisma.product.update).toHaveBeenLastCalledWith({
    where: { id: 'product-1' },
    data: { archived: true },
  });
});

it('looks products up by id, sku or slug and serializes decimals', async () => {
  mockPrisma.product.findFirst.mockResolvedValueOnce(null);
  await expect(service.getProductById('missing')).rejects.toThrow('Product not found');

  mockPrisma.product.findFirst.mockResolvedValue({
    ...productRow,
    category: { id: 'category-1', name: 'Tea', slug: 'tea' },
    supplier: { id: 'supplier-1', name: 'Supplier' },
  });
  const found = await service.getProductById('GT-1');

  expect(mockPrisma.product.findFirst).toHaveBeenLastCalledWith({
    where: {
      OR: [{ id: 'GT-1' }, { sku: 'GT-1' }, { slug: 'GT-1' }],
      archived: false,
    },
    include: { category: true, supplier: true },
  });
  expect(found).toMatchObject({
    _id: 'product-1',
    price: 12.5,
    costPrice: 5,
    discountPercentage: 0,
  });
});

it('builds paginated catalogue filters and maps decimal values', async () => {
  mockPrisma.product.findMany.mockResolvedValue([productRow]);
  mockPrisma.product.count.mockResolvedValue(1);

  const result = await service.getAllProducts({
    categoryId: 'category-1',
    search: 'tea',
    page: 2,
    limit: 5,
  });

  expect(mockPrisma.product.findMany).toHaveBeenCalledWith({
    where: {
      archived: false,
      categoryId: 'category-1',
      OR: [
        { name: { contains: 'tea', mode: 'insensitive' } },
        { sku: { contains: 'tea', mode: 'insensitive' } },
      ],
    },
    include: { category: true, supplier: true },
    orderBy: { createdAt: 'desc' },
    skip: 5,
    take: 5,
  });
  expect(mockPrisma.product.count).toHaveBeenCalledWith({
    where: expect.objectContaining({ archived: false, categoryId: 'category-1' }),
  });
  expect(result).toEqual({
    products: [{ ...productRow, _id: 'product-1' }],
    total: 1,
    page: 2,
    limit: 5,
  });
});
