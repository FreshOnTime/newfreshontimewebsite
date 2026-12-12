const mockReadBlogImage = jest.fn();
const mockSupabaseUpload = jest.fn();
const mockLocalUpload = jest.fn();

jest.mock('@/lib/productImageUpload', () => {
  class MockImageUploadError extends Error {
    status: number;

    constructor(message: string, status = 400) {
      super(message);
      this.status = status;
    }
  }

  return { ImageUploadError: MockImageUploadError, readProductImage: mockReadBlogImage };
});
jest.mock('@/lib/storage/supabaseStorage', () => ({
  getBlogImageStorage: () => ({ uploadFile: mockSupabaseUpload }),
}));
jest.mock('@/lib/storage/localStorage', () => ({
  getBlogImageStorage: () => ({ uploadFile: mockLocalUpload }),
}));

import { ImageUploadError, readBlogImage, storeBlogImage } from '@/lib/blogImageUpload';

const envKeys = [
  'SUPABASE_URL',
  'SUPABASE_SECRET_KEY',
  'SUPABASE_SERVICE_ROLE_KEY',
  'NETLIFY',
  'VERCEL',
  'AWS_LAMBDA_FUNCTION_NAME',
] as const;
const originalEnv = Object.fromEntries(envKeys.map((key) => [key, process.env[key]]));
const image = {
  filename: 'blog.webp',
  bytes: Buffer.from([1, 2, 3]),
  mimeType: 'image/webp',
  originalName: 'original.webp',
};

beforeEach(() => {
  jest.clearAllMocks();
  mockSupabaseUpload.mockReset();
  mockLocalUpload.mockReset();
  for (const key of envKeys) delete process.env[key];
});

afterAll(() => {
  for (const key of envKeys) {
    const value = originalEnv[key];
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
});

it('uploads through Supabase when a URL and secret key are configured', async () => {
  process.env.SUPABASE_URL = 'https://project.supabase.co';
  process.env.SUPABASE_SECRET_KEY = 'secret-key';
  mockSupabaseUpload.mockResolvedValue('https://cdn.example.com/blog.webp');

  await expect(storeBlogImage(image)).resolves.toBe('https://cdn.example.com/blog.webp');
  expect(mockSupabaseUpload).toHaveBeenCalledWith('blog.webp', image.bytes, 'image/webp');
  expect(mockLocalUpload).not.toHaveBeenCalled();
});

it('accepts the legacy service-role key for Supabase storage', async () => {
  process.env.SUPABASE_URL = 'https://project.supabase.co';
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'legacy-secret';
  mockSupabaseUpload.mockResolvedValue('https://cdn.example.com/legacy.webp');

  await expect(storeBlogImage(image)).resolves.toBe('https://cdn.example.com/legacy.webp');
  expect(mockSupabaseUpload).toHaveBeenCalledWith('blog.webp', image.bytes, 'image/webp');
  expect(mockLocalUpload).not.toHaveBeenCalled();
});

it('fails with 503 instead of writing to ephemeral disk on a serverless host', async () => {
  process.env.NETLIFY = 'true';

  const failure = storeBlogImage(image);
  await expect(failure).rejects.toBeInstanceOf(ImageUploadError);
  await expect(failure).rejects.toMatchObject({
    status: 503,
    message: 'Supabase image storage is not configured. Contact an administrator.',
  });
  expect(mockLocalUpload).not.toHaveBeenCalled();
});

it('falls back to local storage outside production when Supabase is absent', async () => {
  mockLocalUpload.mockResolvedValue('/uploads/blog/blog.webp');

  await expect(storeBlogImage(image)).resolves.toBe('/uploads/blog/blog.webp');
  expect(mockLocalUpload).toHaveBeenCalledWith('blog.webp', image.bytes, 'image/webp');
  expect(mockSupabaseUpload).not.toHaveBeenCalled();
});

it('re-exports the shared product image reader and error type', () => {
  expect(readBlogImage).toBe(mockReadBlogImage);
  expect(ImageUploadError).toBeDefined();
});
