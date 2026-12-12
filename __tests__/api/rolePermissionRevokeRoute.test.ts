import type { NextRequest } from 'next/server';
import { DELETE } from '@/app/api/roles/[id]/permissions/[permissionId]/route';
import prisma from '@/lib/prisma';
import { verifyToken as verifyAccessToken } from '@/lib/jwt';
import { roleService } from '@/lib/services/roleService';

jest.mock('@/lib/jwt', () => ({ verifyToken: jest.fn() }));
jest.mock('@/lib/prisma', () => ({
  __esModule: true,
  default: { user: { findUnique: jest.fn() } },
}));
jest.mock('@/lib/services/roleService', () => ({
  roleService: { removePermissionFromRole: jest.fn() },
}));

const db = prisma as unknown as { user: { findUnique: jest.Mock } };
const signToken = verifyAccessToken as jest.Mock;
const revoke = roleService.removePermissionFromRole as jest.Mock;

const request = (authenticated = true) => ({
  url: 'https://freshpick.lk/api/roles/role-1/permissions/perm-1',
  headers: new Headers(),
  cookies: {
    get: (name: string) =>
      authenticated && name === 'accessToken' ? { value: 'valid' } : undefined,
  },
}) as unknown as NextRequest;

const context = { params: Promise.resolve({ id: 'role-1', permissionId: 'perm-1' }) };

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

describe('DELETE role permission', () => {
  it('denies anonymous and non-admin callers before touching role permissions', async () => {
    const anonymous = await DELETE(request(false), context);
    expect(anonymous.status).toBe(401);
    expect(db.user.findUnique).not.toHaveBeenCalled();
    expect(revoke).not.toHaveBeenCalled();

    loginAs('customer');
    const denied = await DELETE(request(), context);
    expect(denied.status).toBe(403);
    expect(revoke).not.toHaveBeenCalled();
  });

  it('requires both the role and permission identifiers', async () => {
    const response = await DELETE(request(), {
      params: Promise.resolve({ id: '', permissionId: 'perm-1' }),
    });
    expect(response.status).toBe(400);
    expect(revoke).not.toHaveBeenCalled();
  });

  it('reports a missing role or permission without claiming success', async () => {
    revoke.mockResolvedValue(null);
    const response = await DELETE(request(), context);
    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ error: 'Role or permission not found' });
    expect(revoke).toHaveBeenCalledWith('role-1', 'perm-1');
  });

  it('revokes the permission from the role and returns the updated role', async () => {
    revoke.mockResolvedValue({ id: 'role-1', name: 'Staff', permissions: [] });
    const response = await DELETE(request(), context);
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      success: true,
      data: { id: 'role-1', permissions: [] },
    });
    expect(revoke).toHaveBeenCalledTimes(1);
    expect(revoke).toHaveBeenCalledWith('role-1', 'perm-1');
  });
});
