import type { NextRequest } from 'next/server';
import { GET, PUT, DELETE } from '@/app/api/roles/[id]/route';
import prisma from '@/lib/prisma';
import { verifyToken as verifyAccessToken } from '@/lib/jwt';
import { roleService } from '@/lib/services/roleService';

jest.mock('@/lib/jwt', () => ({ verifyToken: jest.fn() }));
jest.mock('@/lib/prisma', () => ({
  __esModule: true,
  default: { user: { findUnique: jest.fn() } },
}));
jest.mock('@/lib/services/roleService', () => ({
  roleService: {
    getRoleById: jest.fn(),
    updateRole: jest.fn(),
    deleteRole: jest.fn(),
  },
}));

const db = prisma as unknown as { user: { findUnique: jest.Mock } };
const signToken = verifyAccessToken as jest.Mock;
const readRole = roleService.getRoleById as jest.Mock;
const updateRole = roleService.updateRole as jest.Mock;
const deleteRole = roleService.deleteRole as jest.Mock;

const request = (body: unknown = {}, authenticated = true) => ({
  url: 'https://freshpick.lk/api/roles/role-1',
  headers: new Headers(),
  cookies: {
    get: (name: string) =>
      authenticated && name === 'accessToken' ? { value: 'valid' } : undefined,
  },
  json: async () => body,
}) as unknown as NextRequest;

const context = { params: Promise.resolve({ id: 'role-1' }) };

const loginAs = (role: 'admin' | 'customer') => {
  signToken.mockReturnValue({ userId: `${role}-1`, role, type: 'access' });
  db.user.findUnique.mockResolvedValue({
    id: `${role}-1`,
    email: `${role}@example.com`,
    role,
    firstName: 'Test',
    lastName: null,
    isBanned: false,
    secondaryRoles: [],
  });
};

beforeEach(() => {
  jest.clearAllMocks();
  loginAs('admin');
});

describe('/api/roles/[id]', () => {
  it('denies anonymous and non-admin access to role reads and mutations', async () => {
    const handlers = [GET, PUT, DELETE];
    for (const handler of handlers) {
      expect((await handler(request({}, false), context)).status).toBe(401);
    }
    expect(db.user.findUnique).not.toHaveBeenCalled();
    expect(readRole).not.toHaveBeenCalled();
    expect(updateRole).not.toHaveBeenCalled();
    expect(deleteRole).not.toHaveBeenCalled();

    loginAs('customer');
    for (const handler of handlers) {
      expect((await handler(request({ name: 'Staff' }), context)).status).toBe(403);
    }
    expect(readRole).not.toHaveBeenCalled();
    expect(updateRole).not.toHaveBeenCalled();
    expect(deleteRole).not.toHaveBeenCalled();
  });

  it('returns a role or a 404 without leaking internal errors', async () => {
    readRole.mockResolvedValueOnce(null);
    const missing = await GET(request(), context);
    expect(missing.status).toBe(404);
    expect(await missing.json()).toMatchObject({ success: false, message: 'Role not found' });

    readRole.mockResolvedValueOnce({ id: 'role-1', _id: 'role-1', name: 'Staff' });
    const found = await GET(request(), context);
    expect(found.status).toBe(200);
    expect(await found.json()).toMatchObject({
      success: true,
      message: 'Role retrieved successfully',
      data: { id: 'role-1', name: 'Staff' },
    });
    expect(readRole).toHaveBeenCalledWith('role-1');
  });

  it('validates updates, scopes duplicate-name conflicts, and passes parsed changes to the service', async () => {
    expect((await PUT(request({}), context)).status).toBe(400);
    expect((await PUT(request({ name: '   ' }), context)).status).toBe(400);
    expect(updateRole).not.toHaveBeenCalled();

    updateRole.mockRejectedValueOnce(new Error('Role with name Staff already exists'));
    const conflict = await PUT(request({ name: 'Staff' }), context);
    expect(conflict.status).toBe(400);
    expect(await conflict.json()).toMatchObject({ success: false, message: expect.stringContaining('already exists') });

    updateRole.mockResolvedValueOnce({ id: 'role-1', name: 'Staff', permissions: [] });
    const updated = await PUT(
      request({ name: '  Staff  ', description: null, permissions: ['perm-1'] }),
      context,
    );
    expect(updated.status).toBe(200);
    expect(updateRole).toHaveBeenCalledWith('role-1', {
      name: 'Staff',
      description: null,
      permissions: ['perm-1'],
    });
  });

  it('deletes a role and maps missing roles to 404', async () => {
    deleteRole.mockRejectedValueOnce(new Error('Role not found'));
    const missing = await DELETE(request(), context);
    expect(missing.status).toBe(404);
    expect(await missing.json()).toMatchObject({ success: false, message: 'Role not found' });

    deleteRole.mockResolvedValueOnce(undefined);
    const deleted = await DELETE(request(), context);
    expect(deleted.status).toBe(200);
    expect(await deleted.json()).toMatchObject({ success: true, message: 'Role deleted successfully' });
    expect(deleteRole).toHaveBeenCalledWith('role-1');
  });
});
