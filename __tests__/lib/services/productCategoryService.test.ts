const mockPrisma = {
  category: {
    findMany: jest.fn(),
    findUnique: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  },
};

jest.mock('@/lib/prisma', () => ({ __esModule: true, default: mockPrisma }));

import { ProductCategoryService } from '@/lib/services/productCategoryService';

const service = new ProductCategoryService();
const categoryRow = {
  id: 'category-1',
  slug: 'BAKERY',
  name: 'Bakery',
  description: 'Bakery',
};

beforeEach(() => {
  jest.clearAllMocks();
});

it('requires a code and description and rejects duplicate codes', async () => {
  await expect(service.createCategory({ code: 'BAKERY' })).rejects.toThrow(
    'Code and description are required',
  );
  await expect(service.createCategory({ description: 'Bakery' })).rejects.toThrow(
    'Code and description are required',
  );
  expect(mockPrisma.category.findUnique).not.toHaveBeenCalled();

  mockPrisma.category.findUnique.mockResolvedValue({ ...categoryRow, id: 'category-existing' });
  await expect(service.createCategory({ code: 'BAKERY', description: 'Bakery' })).rejects.toThrow(
    'Category with code BAKERY already exists',
  );
  expect(mockPrisma.category.create).not.toHaveBeenCalled();
});

it('creates a category, falling back to the description for its name', async () => {
  mockPrisma.category.findUnique.mockResolvedValue(null);
  mockPrisma.category.create.mockResolvedValue(categoryRow);

  const created = await service.createCategory({ code: 'BAKERY', description: 'Bakery' });

  expect(mockPrisma.category.create).toHaveBeenCalledWith({
    data: { slug: 'BAKERY', name: 'Bakery', description: 'Bakery' },
  });
  expect(created).toEqual({ ...categoryRow, _id: 'category-1', code: 'BAKERY' });
});

it('lists newest categories first and maps the slug to code', async () => {
  mockPrisma.category.findMany.mockResolvedValue([categoryRow]);
  await expect(service.getAllCategories()).resolves.toEqual([
    { ...categoryRow, _id: 'category-1', code: 'BAKERY' },
  ]);
  expect(mockPrisma.category.findMany).toHaveBeenCalledWith({ orderBy: { createdAt: 'desc' } });

  mockPrisma.category.findUnique.mockResolvedValueOnce(null).mockResolvedValueOnce(categoryRow);
  await expect(service.getCategoryById('missing')).resolves.toBeNull();
  await expect(service.getCategoryById('category-1')).resolves.toMatchObject({
    _id: 'category-1',
    code: 'BAKERY',
  });
  expect(mockPrisma.category.findUnique).toHaveBeenLastCalledWith({
    where: { id: 'category-1' },
  });
});

it('updates partial data, rejects a duplicate slug and returns null on failure', async () => {
  mockPrisma.category.findUnique.mockResolvedValue(null);
  mockPrisma.category.update.mockResolvedValue({ ...categoryRow, name: 'Bread' });

  const updated = await service.updateCategory('category-1', { name: 'Bread' });
  expect(mockPrisma.category.update).toHaveBeenCalledWith({
    where: { id: 'category-1' },
    data: { name: 'Bread' },
  });
  expect(updated).toMatchObject({ _id: 'category-1', code: 'BAKERY', name: 'Bread' });

  mockPrisma.category.findUnique.mockResolvedValue({
    ...categoryRow,
    id: 'category-2',
    slug: 'OTHER',
  });
  await expect(service.updateCategory('category-1', { code: 'OTHER' })).rejects.toThrow(
    'Category with code OTHER already exists',
  );
  expect(mockPrisma.category.update).toHaveBeenCalledTimes(1);

  mockPrisma.category.findUnique.mockResolvedValue(null);
  mockPrisma.category.update.mockRejectedValue(new Error('Record to update not found'));
  await expect(service.updateCategory('missing', { code: 'NEW' })).resolves.toBeNull();
  expect(mockPrisma.category.update).toHaveBeenLastCalledWith({
    where: { id: 'missing' },
    data: { slug: 'NEW' },
  });
});

it('refuses to delete a missing category and deletes an existing one', async () => {
  mockPrisma.category.findUnique.mockResolvedValue(null);
  await expect(service.deleteCategory('missing')).rejects.toThrow('Category not found');
  expect(mockPrisma.category.delete).not.toHaveBeenCalled();

  mockPrisma.category.findUnique.mockResolvedValue(categoryRow);
  await service.deleteCategory('category-1');
  expect(mockPrisma.category.delete).toHaveBeenCalledWith({ where: { id: 'category-1' } });
});
