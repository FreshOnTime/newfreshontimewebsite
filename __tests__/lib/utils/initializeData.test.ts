const mockBrandService = {
  createBrand: jest.fn(),
  getAllBrands: jest.fn(),
};
const mockProductCategoryService = {
  createCategory: jest.fn(),
  getAllCategories: jest.fn(),
};
const mockPermissionService = {
  syncPermissions: jest.fn(),
  getAllPermissions: jest.fn(),
};
const mockRoleService = {
  createRole: jest.fn(),
  getAllRoles: jest.fn(),
};

jest.mock('@/lib/services/brandService', () => ({ brandService: mockBrandService }));
jest.mock('@/lib/services/productCategoryService', () => ({
  productCategoryService: mockProductCategoryService,
}));
jest.mock('@/lib/services/permissionService', () => ({
  permissionService: mockPermissionService,
}));
jest.mock('@/lib/services/roleService', () => ({ roleService: mockRoleService }));

import { initializeDefaultData, checkSystemHealth } from '@/lib/utils/initializeData';

const permissions = [
  { _id: 'p1', resource: 'products', operation: 'create' },
  { _id: 'p2', resource: 'products', operation: 'read' },
  { _id: 'p3', resource: 'products', operation: 'delete' },
  { _id: 'p4', resource: 'brands', operation: 'update' },
  { _id: 'p5', resource: 'categories', operation: 'read' },
  { _id: 'p6', resource: 'storage', operation: 'read' },
  { _id: 'p7', resource: 'storage', operation: 'write' },
  { _id: 'p8', resource: 'users', operation: 'read' },
];

let logSpy: jest.SpyInstance;
let errorSpy: jest.SpyInstance;

beforeEach(() => {
  jest.clearAllMocks();
  mockPermissionService.syncPermissions.mockResolvedValue(undefined);
  mockPermissionService.getAllPermissions.mockResolvedValue(permissions);
  mockBrandService.createBrand.mockResolvedValue({});
  mockProductCategoryService.createCategory.mockResolvedValue({});
  mockRoleService.createRole.mockResolvedValue({});
  logSpy = jest.spyOn(console, 'log').mockImplementation(() => {});
  errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  logSpy.mockRestore();
  errorSpy.mockRestore();
});

describe('initializeDefaultData', () => {
  it('syncs permissions before creating the default brands, categories and roles', async () => {
    const result = await initializeDefaultData();

    expect(result).toBe(true);
    expect(mockPermissionService.syncPermissions).toHaveBeenCalledTimes(1);
    expect(
      mockPermissionService.syncPermissions.mock.invocationCallOrder[0]
    ).toBeLessThan(mockBrandService.createBrand.mock.invocationCallOrder[0]);

    expect(mockBrandService.createBrand).toHaveBeenCalledTimes(4);
    expect(mockBrandService.createBrand.mock.calls.map(([brand]) => brand.code)).toEqual([
      'FP',
      'DEL',
      'KOG',
      'ANK',
    ]);
    expect(mockBrandService.createBrand.mock.calls[0][0]).toEqual({
      code: 'FP',
      name: 'FreshPick',
      description: 'FreshPick house brand',
    });

    expect(mockProductCategoryService.createCategory).toHaveBeenCalledTimes(8);
    expect(
      mockProductCategoryService.createCategory.mock.calls.map(([category]) => category.code)
    ).toEqual(['FRU', 'VEG', 'DAI', 'MEA', 'GRA', 'BEV', 'SNK', 'BAK']);

    expect(mockRoleService.createRole).toHaveBeenCalledTimes(4);
    const rolesByName = Object.fromEntries(
      mockRoleService.createRole.mock.calls.map(([role]) => [role.name, role])
    );
    expect(rolesByName.admin.permissions).toEqual(permissions.map((permission) => permission._id));
    expect(rolesByName.inventory_manager.permissions).toEqual(['p1', 'p2', 'p3', 'p4', 'p5']);
    expect(rolesByName.content_creator.permissions).toEqual(['p1', 'p2', 'p6']);
    expect(rolesByName.customer.permissions).toEqual(['p2', 'p5', 'p6', 'p8']);
    expect(rolesByName.admin.description).toBe('Full system access');
    expect(logSpy).toHaveBeenCalledWith('✓ Default data initialization completed!');
  });

  it('continues when seed rows already exist', async () => {
    mockBrandService.createBrand.mockRejectedValue(
      new Error('Brand with code FP already exists')
    );
    mockProductCategoryService.createCategory.mockRejectedValue(
      new Error('Category with code FRU already exists')
    );
    mockRoleService.createRole.mockRejectedValue(new Error('Role with name admin already exists'));

    const result = await initializeDefaultData();

    expect(result).toBe(true);
    expect(mockBrandService.createBrand).toHaveBeenCalledTimes(4);
    expect(mockProductCategoryService.createCategory).toHaveBeenCalledTimes(8);
    expect(mockRoleService.createRole).toHaveBeenCalledTimes(4);
    expect(logSpy).toHaveBeenCalledWith('- Brand FreshPick already exists');
    expect(logSpy).toHaveBeenCalledWith('- Category Fresh Fruits already exists');
    expect(logSpy).toHaveBeenCalledWith('- Role admin already exists');
  });

  it('logs unexpected per-item errors and keeps initializing the rest', async () => {
    mockBrandService.createBrand
      .mockRejectedValueOnce(new Error('network down'))
      .mockResolvedValue({});
    mockRoleService.createRole
      .mockRejectedValueOnce(new Error('unexpected role failure'))
      .mockResolvedValue({});

    const result = await initializeDefaultData();

    expect(result).toBe(true);
    expect(mockBrandService.createBrand).toHaveBeenCalledTimes(4);
    expect(mockProductCategoryService.createCategory).toHaveBeenCalledTimes(8);
    expect(mockRoleService.createRole).toHaveBeenCalledTimes(4);
    expect(errorSpy).toHaveBeenCalledWith(
      '✗ Error creating brand FreshPick:',
      expect.any(Error)
    );
    expect(errorSpy).toHaveBeenCalledWith('✗ Error creating role admin:', expect.any(Error));
  });

  it('returns false and stops when permission synchronization fails', async () => {
    mockPermissionService.syncPermissions.mockRejectedValue(new Error('permission sync failed'));

    const result = await initializeDefaultData();

    expect(result).toBe(false);
    expect(mockBrandService.createBrand).not.toHaveBeenCalled();
    expect(mockProductCategoryService.createCategory).not.toHaveBeenCalled();
    expect(mockRoleService.createRole).not.toHaveBeenCalled();
    expect(errorSpy).toHaveBeenCalledWith(
      '✗ Error initializing default data:',
      expect.any(Error)
    );
  });
});

describe('checkSystemHealth', () => {
  it('reports counts from every service', async () => {
    mockBrandService.getAllBrands.mockResolvedValue([{ id: 'b1' }, { id: 'b2' }]);
    mockProductCategoryService.getAllCategories.mockResolvedValue([
      { id: 'c1' },
      { id: 'c2' },
      { id: 'c3' },
    ]);
    mockPermissionService.getAllPermissions.mockResolvedValue(permissions);
    mockRoleService.getAllRoles.mockResolvedValue([{ id: 'r1' }, { id: 'r2' }, { id: 'r3' }, { id: 'r4' }]);

    await expect(checkSystemHealth()).resolves.toEqual({
      status: 'healthy',
      counts: { brands: 2, categories: 3, permissions: 8, roles: 4 },
    });
    expect(mockBrandService.getAllBrands).toHaveBeenCalledTimes(1);
    expect(mockProductCategoryService.getAllCategories).toHaveBeenCalledTimes(1);
    expect(mockPermissionService.getAllPermissions).toHaveBeenCalledTimes(1);
    expect(mockRoleService.getAllRoles).toHaveBeenCalledTimes(1);
  });

  it('reports an Error message as unhealthy', async () => {
    mockBrandService.getAllBrands.mockRejectedValue(new Error('database offline'));

    await expect(checkSystemHealth()).resolves.toEqual({
      status: 'unhealthy',
      error: 'database offline',
    });
    expect(errorSpy).toHaveBeenCalledWith('✗ System health check failed:', expect.any(Error));
  });

  it('reports "Unknown error" for non-Error failures', async () => {
    mockBrandService.getAllBrands.mockRejectedValue('connection reset');

    await expect(checkSystemHealth()).resolves.toEqual({
      status: 'unhealthy',
      error: 'Unknown error',
    });
  });
});
