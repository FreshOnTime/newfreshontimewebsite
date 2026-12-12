import type { NextRequest } from 'next/server';
import { POST } from '@/app/api/upload/images/blogs/route';
import {
  ImageUploadError,
  readBlogImage,
  storeBlogImage,
} from '@/lib/blogImageUpload';

jest.mock('@/lib/middleware/adminAuth', () => ({
  requireAdminSimple: (handler: unknown) => handler,
}));

jest.mock('@/lib/blogImageUpload', () => {
  class MockImageUploadError extends Error {
    constructor(message: string, public status = 400) {
      super(message);
    }
  }
  return {
    ImageUploadError: MockImageUploadError,
    readBlogImage: jest.fn(),
    storeBlogImage: jest.fn(),
  };
});

const readImage = readBlogImage as jest.Mock;
const storeImage = storeBlogImage as jest.Mock;
const request = () => new Request('http://localhost/api/upload/images/blogs', {
  method: 'POST',
}) as unknown as NextRequest;

beforeEach(() => {
  jest.clearAllMocks();
});

describe('POST blog image upload', () => {
  it('rejects a missing image without touching storage', async () => {
    readImage.mockRejectedValue(new ImageUploadError('Choose an image to upload'));

    const response = await POST(request());
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: 'Choose an image to upload' });
    expect(storeImage).not.toHaveBeenCalled();
  });

  it('preserves validation status codes for invalid images', async () => {
    readImage.mockRejectedValue(new ImageUploadError('Image uploads must be within 4 MB', 413));

    const response = await POST(request());
    expect(response.status).toBe(413);
    expect(await response.json()).toEqual({ error: 'Image uploads must be within 4 MB' });
    expect(storeImage).not.toHaveBeenCalled();
  });

  it('stores a validated blog image and returns its durable URL', async () => {
    readImage.mockResolvedValue({
      bytes: Buffer.from('image-bytes'),
      mimeType: 'image/webp',
      filename: 'blog.webp',
      originalName: 'cover.webp',
    });
    storeImage.mockResolvedValue(
      'https://project.supabase.co/storage/v1/object/public/freshpick-images/blog-images/blog.webp',
    );

    const response = await POST(request());
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      success: true,
      message: 'Blog image uploaded',
      data: {
        url: 'https://project.supabase.co/storage/v1/object/public/freshpick-images/blog-images/blog.webp',
        filename: 'blog.webp',
        originalName: 'cover.webp',
        size: 11,
        type: 'image/webp',
      },
    });
    expect(storeImage).toHaveBeenCalledWith(
      expect.objectContaining({ filename: 'blog.webp', mimeType: 'image/webp' }),
    );
  });

  it('does not leak storage failures', async () => {
    const log = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    try {
      readImage.mockResolvedValue({
        bytes: Buffer.from('image-bytes'),
        mimeType: 'image/png',
        filename: 'blog.png',
        originalName: 'cover.png',
      });
      storeImage.mockRejectedValue(new Error('bucket credentials rejected'));

      const response = await POST(request());
      expect(response.status).toBe(500);
      expect(await response.json()).toEqual({
        error: 'Unable to upload this image. Please retry.',
      });
    } finally {
      log.mockRestore();
    }
  });
});
