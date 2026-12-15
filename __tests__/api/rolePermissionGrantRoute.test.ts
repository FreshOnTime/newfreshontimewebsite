import type { NextRequest } from 'next/server';
import { POST } from '@/app/api/roles/[id]/permissions/route';
import prisma from '@/lib/prisma';
import { verifyToken as verifyAccessToken } from '@/lib/jwt';
import { roleService } from '@/lib/services/roleService';

jest.mock('@/lib/jwt', () => ({ verifyToken: jest.fn() }));
jest.mock('@/lib/prisma', () => ({
  __esModule: true,
  default: { user: { findUnique: jest.fn() } },
}));
jest.mock('@/lib/services/roleService', () => ({
  roleService: { addPermissionToRole: jest.fn() },
}));

const db = prisma as unknown as { user: { findUnique: jest.Mock } };
const signToken = verifyAccessToken as jest.Mock;
const grant = roleService.addPermissionToRole as jest.Mock;

const request = (body: unknown, authenticated = true) => ({
  url: 'https://freshpick.lk/api/roles/role-1/permissions',
  headers: new Headers(),
  cookies: {
    get: (name: string) =>
      authenticated && name === 'accessToken' ? { value: 'valid' } : undefined,
  },
  json: async () => body,
}) as unknown as NextRequest;

const malformedRequest = () => ({
  headers: new Headers(),
  cookies: { get: () => ({ value: 'valid' }) },
  json: async () => {
    throw new SyntaxError('Unexpected token');
  },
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

describe('POST role permission', () => {
  it('denies anonymous and non-admin callers before granting anything', async () => {
    const anonymous = await POST(request({ permissionId: 'perm-1' }, false), context);
    expect(anonymous.status).toBe(401);
    expect(db.user.findUnique).not.toHaveBeenCalled();
    expect(grant).not.toHaveBeenCalled();

    loginAs('customer');
    const denied = await POST(request({ permissionId: 'perm-1' }), context);
    expect(denied.status).toBe(403);
    expect(grant).not.toHaveBeenCalled();
  });

  it('rejects missing, empty, or malformed permission payloads', async () => {
    expect((await POST(request({}), context)).status).toBe(400);
    expect((await POST(request({ permissionId: '   ' }), context)).status).toBe(400);
    expect((await POST(malformedRequest(), context)).status).toBe(400);
    expect(grant).not.toHaveBeenCalled();
  });

  it('reports a missing role or permission instead of creating a link', async () => {
    grant.mockResolvedValue(null);
    const response = await POST(request({ permissionId: 'perm-1' }), context);
    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ error: 'Role or permission not found' });
    expect(grant).toHaveBeenCalledWith('role-1', 'perm-1');
  });

  it('grants a trimmed permission id and returns the updated role', async () => {
    grant.mockResolvedValue({ id: 'role-1', name: 'Staff', permissions: [{ id: 'perm-1' }] });
    const response = await POST(request({ permissionId: '  perm-1  ' }), context);
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      success: true,
      data: { id: 'role-1', permissions: [{ id: 'perm-1' }] },
    });
    expect(grant).toHaveBeenCalledWith('role-1', 'perm-1');
  });
});
