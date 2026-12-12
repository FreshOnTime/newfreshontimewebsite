import type { NextRequest } from 'next/server';
import { GET, PUT } from '@/app/api/products/brands/[id]/route';
import { brandService } from '@/lib/services/brandService';

jest.mock('@/lib/auth', () => ({ requireAdmin: (handler: unknown) => handler }));
jest.mock('@/lib/services/brandService', () => ({
  brandService: { getBrandById: jest.fn(), updateBrand: jest.fn() },
}));

const service = brandService as unknown as {
  getBrandById: jest.Mock;
  updateBrand: jest.Mock;
};

const context = { params: Promise.resolve({ id: 'brand-1' }) };
const brand = { id: 'brand-1', code: 'FRESH', name: 'Fresh Pick', description: null, _id: 'brand-1' };

function request(body?: unknown) {
  return {
    headers: new Headers(),
    json: async () => body,
  } as unknown as NextRequest;
}

beforeEach(() => {
  jest.clearAllMocks();
});

describe('GET /api/products/brands/[id]', () => {
  it('returns not found when the brand does not exist', async () => {
    service.getBrandById.mockResolvedValue(null);

    const response = await GET(request(), context);

    expect(response.status).toBe(404);
    expect(await response.json()).toMatchObject({ success: false, message: 'Brand not found' });
  });

  it('returns the requested brand', async () => {
    service.getBrandById.mockResolvedValue(brand);

    const response = await GET(request(), context);
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toMatchObject({ success: true, message: 'Brand retrieved successfully', data: brand });
    expect(service.getBrandById).toHaveBeenCalledWith('brand-1');
  });
});

describe('PUT /api/products/brands/[id]', () => {
  it('updates the brand through the service', async () => {
    service.updateBrand.mockResolvedValue({ ...brand, name: 'FreshPick LK' });

    const response = await PUT(request({ name: 'FreshPick LK' }), context);
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toMatchObject({
      success: true,
      message: 'Brand updated successfully',
      data: { name: 'FreshPick LK' },
    });
    expect(service.updateBrand).toHaveBeenCalledWith('brand-1', { name: 'FreshPick LK' });
  });

  it('rejects a duplicate brand code', async () => {
    service.updateBrand.mockRejectedValue(new Error('Brand with code FRESH already exists'));

    const response = await PUT(request({ code: 'FRESH' }), context);

    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({
      success: false,
      message: 'Brand with code FRESH already exists',
    });
  });
});
