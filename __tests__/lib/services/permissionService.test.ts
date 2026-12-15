import prisma from '@/lib/prisma';
import { PermissionService } from '@/lib/services/permissionService';

jest.mock('@/lib/prisma', () => ({
  __esModule: true,
  default: {
    permission: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      upsert: jest.fn(),
    },
  },
}));

const db = prisma as unknown as {
  permission: {
    findMany: jest.Mock;
    findUnique: jest.Mock;
    create: jest.Mock;
    update: jest.Mock;
    delete: jest.Mock;
    upsert: jest.Mock;
  };
};

const permissionRow = {
  id: 'perm-1',
  resource: 'products:create',
  operation: 'create',
  description: 'Create products',
};

describe('PermissionService', () => {
  let service: PermissionService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new PermissionService();
  });

  it('lists permissions ordered by resource and operation, adding _id', async () => {
    db.permission.findMany.mockResolvedValue([permissionRow]);

    const result = await service.getAllPermissions();

    expect(db.permission.findMany).toHaveBeenCalledWith({
      orderBy: [{ resource: 'asc' }, { operation: 'asc' }],
    });
    expect(result).toEqual([{ ...permissionRow, _id: 'perm-1' }]);
  });

  it('returns null when a permission id does not exist', async () => {
    db.permission.findUnique.mockResolvedValue(null);

    await expect(service.getPermissionById('missing')).resolves.toBeNull();
  });

  it('requires resource, operation and description before writing', async () => {
    await expect(service.createPermission({ resource: 'products:read' })).rejects.toThrow(
      'Resource, operation, and description are required',
    );
    expect(db.permission.findUnique).not.toHaveBeenCalled();
    expect(db.permission.create).not.toHaveBeenCalled();
  });

  it('rejects a duplicate resource', async () => {
    db.permission.findUnique.mockResolvedValue(permissionRow);

    await expect(
      service.createPermission({
        resource: 'products:create',
        operation: 'create',
        description: 'Duplicate',
      }),
    ).rejects.toThrow('Permission for products:create:create already exists');
    expect(db.permission.create).not.toHaveBeenCalled();
  });

  it('creates a permission and serializes it', async () => {
    db.permission.findUnique.mockResolvedValue(null);
    db.permission.create.mockResolvedValue({ ...permissionRow, id: 'perm-2' });

    const result = await service.createPermission({
      resource: 'orders:read',
      operation: 'read',
      description: 'Read orders',
    });

    expect(db.permission.create).toHaveBeenCalledWith({
      data: {
        resource: 'orders:read',
        operation: 'read',
        description: 'Read orders',
      },
    });
    expect(result).toMatchObject({ _id: 'perm-2', resource: 'products:create' });
  });

  it('rejects renaming a permission onto another existing resource', async () => {
    db.permission.findUnique.mockResolvedValue({ ...permissionRow, id: 'other' });

    await expect(
      service.updatePermission('perm-1', { resource: 'products:create' }),
    ).rejects.toThrow('Permission for products:create:create already exists');
    expect(db.permission.update).not.toHaveBeenCalled();
  });

  it('returns null when the update target disappears', async () => {
    db.permission.update.mockRejectedValue(new Error('not found'));

    await expect(service.updatePermission('perm-1', { description: 'New' })).resolves.toBeNull();
  });

  it('refuses to delete a missing permission and deletes an existing one', async () => {
    db.permission.findUnique.mockResolvedValue(null);
    await expect(service.deletePermission('missing')).rejects.toThrow('Permission not found');
    expect(db.permission.delete).not.toHaveBeenCalled();

    db.permission.findUnique.mockResolvedValue(permissionRow);
    await service.deletePermission('perm-1');
    expect(db.permission.delete).toHaveBeenCalledWith({ where: { id: 'perm-1' } });
  });

  it('upserts every default permission idempotently', async () => {
    await service.syncPermissions();

    expect(db.permission.upsert).toHaveBeenCalledTimes(22);
    expect(db.permission.upsert).toHaveBeenCalledWith({
      where: { resource: 'products:create' },
      update: { operation: 'create', description: 'Create products' },
      create: { resource: 'products:create', operation: 'create', description: 'Create products' },
    });
  });
});
