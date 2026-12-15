import { getBaseUrl, withBase } from '@/lib/serverUrl';

const keys = [
  'NEXT_PUBLIC_API_URL',
  'URL',
  'DEPLOY_PRIME_URL',
  'DEPLOY_URL',
  'NETLIFY',
  'VERCEL_URL',
  'NEXT_PUBLIC_SITE_URL',
  'HOST',
  'PORT',
] as const;
const original: Record<string, string | undefined> = {};
for (const key of keys) original[key] = process.env[key];

beforeEach(() => {
  for (const key of keys) delete process.env[key];
});

afterAll(() => {
  for (const key of keys) {
    const value = original[key];
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
});

it('prefers an explicit API URL with a protocol and trims the trailing slash', () => {
  process.env.NEXT_PUBLIC_API_URL = 'https://api.freshpick.lk/';
  expect(getBaseUrl()).toBe('https://api.freshpick.lk');

  delete process.env.NEXT_PUBLIC_API_URL;
  process.env.NEXT_PUBLIC_SITE_URL = 'https://freshpick.lk/';
  expect(getBaseUrl()).toBe('https://freshpick.lk');
});

it('uses the hosting provider URL when one is available', () => {
  process.env.NETLIFY = 'true';
  process.env.URL = 'https://freshpick.netlify.app/';
  expect(getBaseUrl()).toBe('https://freshpick.netlify.app');

  delete process.env.NETLIFY;
  delete process.env.URL;
  process.env.VERCEL_URL = 'freshpick.vercel.app';
  process.env.NEXT_PUBLIC_SITE_URL = 'https://ignored.example';
  expect(getBaseUrl()).toBe('https://freshpick.vercel.app');
});

it('falls back to the local host and normalizes withBase paths', () => {
  process.env.HOST = '127.0.0.1';
  process.env.PORT = '4000';
  expect(getBaseUrl()).toBe('http://127.0.0.1:4000');
  expect(withBase('/api/health')).toBe('http://127.0.0.1:4000/api/health');
  expect(withBase('api/health')).toBe('http://127.0.0.1:4000/api/health');
});
