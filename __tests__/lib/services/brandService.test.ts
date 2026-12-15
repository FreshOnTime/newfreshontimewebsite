const mockPrisma = {
  brand: {
    findMany: jest.fn(),
    findUnique: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  },
};

jest.mock('@/lib/prisma', () => ({ __esModule: true, default: mockPrisma }));

import { BrandService } from '@/lib/services/brandService';

const service = new BrandService();
const brandRow = { id: 'brand-1', code: 'FRESH', name: 'Fresh', description: null };

beforeEach(() => {
  jest.clearAllMocks();
});

it('rejects missing or duplicate codes before creating a brand', async () => {
  await expect(service.createBrand({})).rejects.toThrow('Code and name are required');
  await expect(service.createBrand({ code: 'FRESH' })).rejects.toThrow('Code and name are required');
  expect(mockPrisma.brand.findUnique).not.toHaveBeenCalled();

  mockPrisma.brand.findUnique.mockResolvedValue({ ...brandRow, id: 'brand-existing' });
  await expect(service.createBrand({ code: 'FRESH', name: 'Another' })).rejects.toThrow(
    'Brand with code FRESH already exists',
  );
  expect(mockPrisma.brand.create).not.toHaveBeenCalled();
});

it('creates a brand with a null description and serializes its id', async () => {
  mockPrisma.brand.findUnique.mockResolvedValue(null);
  mockPrisma.brand.create.mockResolvedValue(brandRow);

  const created = await service.createBrand({ code: 'FRESH', name: 'Fresh' });

  expect(mockPrisma.brand.create).toHaveBeenCalledWith({
    data: { code: 'FRESH', name: 'Fresh', description: null },
  });
  expect(created).toEqual({ ...brandRow, _id: 'brand-1' });
});

it('lists newest brands first and returns null for a missing id', async () => {
  mockPrisma.brand.findMany.mockResolvedValue([brandRow]);
  await expect(service.getAllBrands()).resolves.toEqual([{ ...brandRow, _id: 'brand-1' }]);
  expect(mockPrisma.brand.findMany).toHaveBeenCalledWith({ orderBy: { createdAt: 'desc' } });

  mockPrisma.brand.findUnique.mockResolvedValueOnce(null).mockResolvedValueOnce(brandRow);
  await expect(service.getBrandById('missing')).resolves.toBeNull();
  await expect(service.getBrandById('brand-1')).resolves.toEqual({ ...brandRow, _id: 'brand-1' });
  expect(mockPrisma.brand.findUnique).toHaveBeenLastCalledWith({ where: { id: 'brand-1' } });
});

it('updates only supplied fields and reports conflicts or failed writes', async () => {
  mockPrisma.brand.findUnique.mockResolvedValue(null);
  mockPrisma.brand.update.mockResolvedValue({ ...brandRow, name: 'Updated' });

  const updated = await service.updateBrand('brand-1', { name: 'Updated' });
  expect(mockPrisma.brand.update).toHaveBeenCalledWith({
    where: { id: 'brand-1' },
    data: { name: 'Updated' },
  });
  expect(updated).toEqual({ ...brandRow, name: 'Updated', _id: 'brand-1' });

  mockPrisma.brand.findUnique.mockResolvedValue({ ...brandRow, id: 'brand-2', code: 'OTHER' });
  await expect(service.updateBrand('brand-1', { code: 'OTHER' })).rejects.toThrow(
    'Brand with code OTHER already exists',
  );
  expect(mockPrisma.brand.update).toHaveBeenCalledTimes(1);

  mockPrisma.brand.findUnique.mockResolvedValue(null);
  mockPrisma.brand.update.mockRejectedValue(new Error('Record to update not found'));
  await expect(service.updateBrand('missing', { code: 'NEW' })).resolves.toBeNull();
  expect(mockPrisma.brand.update).toHaveBeenLastCalledWith({
    where: { id: 'missing' },
    data: { code: 'NEW' },
  });
});

it('refuses to delete a missing brand and deletes an existing one', async () => {
  mockPrisma.brand.findUnique.mockResolvedValue(null);
  await expect(service.deleteBrand('missing')).rejects.toThrow('Brand not found');
  expect(mockPrisma.brand.delete).not.toHaveBeenCalled();

  mockPrisma.brand.findUnique.mockResolvedValue(brandRow);
  await service.deleteBrand('brand-1');
  expect(mockPrisma.brand.delete).toHaveBeenCalledWith({ where: { id: 'brand-1' } });
});
