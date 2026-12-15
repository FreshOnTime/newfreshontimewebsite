import type { NextRequest } from 'next/server';
import { PUT, DELETE } from '@/app/api/permissions/[id]/route';
import { permissionService } from '@/lib/services/permissionService';

jest.mock('@/lib/auth', () => ({ requireAdmin: (handler: unknown) => handler }));
jest.mock('@/lib/services/permissionService', () => ({
  permissionService: { updatePermission: jest.fn(), deletePermission: jest.fn() },
}));

const service = permissionService as unknown as {
  updatePermission: jest.Mock;
  deletePermission: jest.Mock;
};

function request(body: unknown) {
  return {
    headers: new Headers(),
    json: async () => body,
  } as unknown as NextRequest;
}

const context = { params: Promise.resolve({ id: 'permission-1' }) };
const permission = {
  id: 'permission-1',
  resource: 'orders:read',
  operation: 'read',
  description: 'Read orders',
  _id: 'permission-1',
};

beforeEach(() => {
  jest.clearAllMocks();
});

describe('PUT /api/permissions/[id]', () => {
  it('rejects an empty permission update before calling the service', async () => {
    const response = await PUT(request({}), context);

    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ success: false, message: 'Invalid permission update' });
    expect(service.updatePermission).not.toHaveBeenCalled();
  });

  it('returns not found when the permission does not exist', async () => {
    service.updatePermission.mockResolvedValue(null);

    const response = await PUT(request({ description: 'Updated description' }), context);

    expect(response.status).toBe(404);
    expect(await response.json()).toMatchObject({ success: false, message: 'Permission not found' });
    expect(service.updatePermission).toHaveBeenCalledWith('permission-1', {
      description: 'Updated description',
    });
  });

  it('updates and returns the permission', async () => {
    service.updatePermission.mockResolvedValue(permission);

    const response = await PUT(request({ operation: 'read' }), context);
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toMatchObject({
      success: true,
      message: 'Permission updated successfully',
      data: permission,
    });
  });
});

describe('DELETE /api/permissions/[id]', () => {
  it('returns not found when the service cannot find the permission', async () => {
    service.deletePermission.mockRejectedValue(new Error('Permission not found'));

    const response = await DELETE(request({}), context);

    expect(response.status).toBe(404);
    expect(await response.json()).toMatchObject({ success: false, message: 'Permission not found' });
    expect(service.deletePermission).toHaveBeenCalledWith('permission-1');
  });
});
