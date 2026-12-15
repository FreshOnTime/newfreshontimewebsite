import prisma from '@/lib/prisma';
import { RoleService } from '@/lib/services/roleService';

jest.mock('@/lib/prisma', () => ({
  __esModule: true,
  default: {
    role: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
  },
}));

const db = prisma as unknown as {
  role: {
    findMany: jest.Mock;
    findUnique: jest.Mock;
    create: jest.Mock;
    update: jest.Mock;
    delete: jest.Mock;
  };
};

const roleRow = {
  id: 'role-1',
  name: 'editor',
  description: 'Content editor',
  permissions: [{ id: 'perm-1' }],
};

describe('RoleService', () => {
  let service: RoleService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new RoleService();
  });

  it('lists roles newest first and adds _id', async () => {
    db.role.findMany.mockResolvedValue([roleRow]);

    const result = await service.getAllRoles();

    expect(db.role.findMany).toHaveBeenCalledWith({
      include: { permissions: true },
      orderBy: { createdAt: 'desc' },
    });
    expect(result).toEqual([{ ...roleRow, _id: 'role-1' }]);
  });

  it('finds roles by name with permissions included', async () => {
    db.role.findUnique.mockResolvedValue(roleRow);

    await expect(service.getRoleByName('editor')).resolves.toMatchObject({
      _id: 'role-1',
      permissions: [{ id: 'perm-1' }],
    });
    expect(db.role.findUnique).toHaveBeenCalledWith({
      where: { name: 'editor' },
      include: { permissions: true },
    });
  });

  it('requires a name and rejects duplicates', async () => {
    await expect(service.createRole({})).rejects.toThrow('Role name is required');

    db.role.findUnique.mockResolvedValue(roleRow);
    await expect(service.createRole({ name: 'editor' })).rejects.toThrow(
      'Role with name editor already exists',
    );
    expect(db.role.create).not.toHaveBeenCalled();
  });

  it('connects supplied permissions when creating a role', async () => {
    db.role.findUnique.mockResolvedValue(null);
    db.role.create.mockResolvedValue(roleRow);

    const result = await service.createRole({
      name: 'editor',
      description: 'Content editor',
      permissions: ['perm-1', 'perm-2'],
    });

    expect(db.role.create).toHaveBeenCalledWith({
      data: {
        name: 'editor',
        description: 'Content editor',
        permissions: { connect: [{ id: 'perm-1' }, { id: 'perm-2' }] },
      },
      include: { permissions: true },
    });
    expect(result._id).toBe('role-1');
  });

  it('rejects renaming onto another role', async () => {
    db.role.findUnique.mockResolvedValue({ ...roleRow, id: 'role-2' });

    await expect(service.updateRole('role-1', { name: 'editor' })).rejects.toThrow(
      'Role with name editor already exists',
    );
    expect(db.role.update).not.toHaveBeenCalled();
  });

  it('sets the exact permission list and returns null when the role is missing', async () => {
    db.role.update.mockResolvedValueOnce(roleRow);
    await service.updateRole('role-1', { permissions: ['perm-2'] });
    expect(db.role.update).toHaveBeenCalledWith({
      where: { id: 'role-1' },
      data: { permissions: { set: [{ id: 'perm-2' }] } },
      include: { permissions: true },
    });

    db.role.update.mockRejectedValueOnce(new Error('missing'));
    await expect(service.updateRole('role-x', { description: 'x' })).resolves.toBeNull();
  });

  it('connects and disconnects permissions, returning null on failure', async () => {
    db.role.update.mockResolvedValue(roleRow);
    await service.addPermissionToRole('role-1', 'perm-2');
    expect(db.role.update).toHaveBeenCalledWith({
      where: { id: 'role-1' },
      data: { permissions: { connect: { id: 'perm-2' } } },
      include: { permissions: true },
    });

    await service.removePermissionFromRole('role-1', 'perm-2');
    expect(db.role.update).toHaveBeenCalledWith({
      where: { id: 'role-1' },
      data: { permissions: { disconnect: { id: 'perm-2' } } },
      include: { permissions: true },
    });

    db.role.update.mockRejectedValueOnce(new Error('missing'));
    await expect(service.addPermissionToRole('missing', 'perm-2')).resolves.toBeNull();
  });

  it('refuses to delete a missing role and deletes an existing one', async () => {
    db.role.findUnique.mockResolvedValue(null);
    await expect(service.deleteRole('missing')).rejects.toThrow('Role not found');
    expect(db.role.delete).not.toHaveBeenCalled();

    db.role.findUnique.mockResolvedValue(roleRow);
    await service.deleteRole('role-1');
    expect(db.role.delete).toHaveBeenCalledWith({ where: { id: 'role-1' } });
  });
});
