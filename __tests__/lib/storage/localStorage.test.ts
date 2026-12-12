import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { LocalStorageService } from '@/lib/storage/localStorage';

describe('LocalStorageService', () => {
  let root: string;
  let cwdSpy: jest.SpyInstance;

  beforeEach(async () => {
    root = await fs.mkdtemp(path.join(os.tmpdir(), 'freshpick-storage-'));
    cwdSpy = jest.spyOn(process, 'cwd').mockReturnValue(root);
    delete process.env.NETLIFY;
    delete process.env.VERCEL;
    delete process.env.AWS_LAMBDA_FUNCTION_NAME;
  });

  afterEach(async () => {
    cwdSpy.mockRestore();
    await fs.rm(root, { recursive: true, force: true });
  });

  it('writes, lists, checks and deletes files in the public uploads directory', async () => {
    const storage = new LocalStorageService('products');
    const buffer = Buffer.from('image-bytes');

    const url = await storage.uploadFile('photo.png', buffer, 'image/png');

    expect(url).toBe('/uploads/products/photo.png');
    expect(await storage.fileExists('photo.png')).toBe(true);
    expect(await storage.listFiles('pho')).toEqual(['photo.png']);
    expect(await fs.readFile(path.join(root, 'public/uploads/products/photo.png'))).toEqual(buffer);

    await storage.deleteFile('photo.png');
    expect(await storage.fileExists('photo.png')).toBe(false);
    await expect(storage.deleteFile('missing.png')).resolves.toBeUndefined();
  });

  it('returns base64 data URLs and skips disk access on serverless hosts', async () => {
    process.env.NETLIFY = 'true';
    const storage = new LocalStorageService('products');

    expect(storage.isServerlessEnvironment()).toBe(true);
    await expect(storage.uploadFile('photo.png', Buffer.from('abc'), 'image/png'))
      .resolves.toBe('data:image/png;base64,YWJj');
    expect(await storage.fileExists('photo.png')).toBe(false);
    expect(await storage.listFiles()).toEqual([]);
    await expect(storage.deleteFile('photo.png')).resolves.toBeUndefined();
  });
});
