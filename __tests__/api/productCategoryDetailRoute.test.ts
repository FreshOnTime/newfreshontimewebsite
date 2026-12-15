import type { NextRequest } from 'next/server';
import { GET, PUT } from '@/app/api/products/categories/[id]/route';
import { productCategoryService } from '@/lib/services/productCategoryService';

jest.mock('@/lib/auth', () => ({ requireAdmin: (handler: unknown) => handler }));
jest.mock('@/lib/services/productCategoryService', () => ({
  productCategoryService: { getCategoryById: jest.fn(), updateCategory: jest.fn() },
}));

const service = productCategoryService as unknown as {
  getCategoryById: jest.Mock;
  updateCategory: jest.Mock;
};

const context = { params: Promise.resolve({ id: 'category-1' }) };
const category = {
  id: 'category-1',
  slug: 'produce',
  name: 'Produce',
  description: 'Fresh produce',
  _id: 'category-1',
  code: 'produce',
};

function request(body?: unknown) {
  return {
    headers: new Headers(),
    json: async () => body,
  } as unknown as NextRequest;
}

beforeEach(() => {
  jest.clearAllMocks();
});

describe('GET /api/products/categories/[id]', () => {
  it('returns not found when the category does not exist', async () => {
    service.getCategoryById.mockResolvedValue(null);

    const response = await GET(request(), context);

    expect(response.status).toBe(404);
    expect(await response.json()).toMatchObject({ success: false, message: 'Category not found' });
  });

  it('returns the requested category', async () => {
    service.getCategoryById.mockResolvedValue(category);

    const response = await GET(request(), context);
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toMatchObject({ success: true, message: 'Category retrieved successfully', data: category });
    expect(service.getCategoryById).toHaveBeenCalledWith('category-1');
  });
});

describe('PUT /api/products/categories/[id]', () => {
  it('updates the category through the service', async () => {
    service.updateCategory.mockResolvedValue({ ...category, name: 'Fresh Produce' });

    const response = await PUT(request({ name: 'Fresh Produce' }), context);
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toMatchObject({
      success: true,
      message: 'Category updated successfully',
      data: { name: 'Fresh Produce' },
    });
    expect(service.updateCategory).toHaveBeenCalledWith('category-1', { name: 'Fresh Produce' });
  });

  it('rejects a duplicate category code', async () => {
    service.updateCategory.mockRejectedValue(new Error('Category with code produce already exists'));

    const response = await PUT(request({ code: 'produce' }), context);

    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({
      success: false,
      message: 'Category with code produce already exists',
    });
  });
});
