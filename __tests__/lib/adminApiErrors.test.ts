import { NextResponse } from 'next/server';
import { adminDataError } from '@/lib/adminApiErrors';

const json = NextResponse.json as unknown as jest.Mock;

beforeEach(() => {
  json.mockClear();
  jest.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  jest.restoreAllMocks();
});

it('reports a missing table as an outdated deployment rather than an empty queue', async () => {
  const response = adminDataError({ code: 'P2021' }, 'Could not load the queue');
  expect(response.status).toBe(503);
  await expect(response.json()).resolves.toEqual({
    error: expect.stringContaining('Apply the latest database migrations'),
    code: 'DATABASE_SCHEMA_OUTDATED',
  });
  expect(json).toHaveBeenCalledWith(expect.objectContaining({ code: 'DATABASE_SCHEMA_OUTDATED' }), {
    status: 503,
    headers: { 'Cache-Control': 'private, no-store' },
  });
});

it('treats a missing column as an outdated schema too', () => {
  expect(adminDataError({ code: 'P2022' }, 'Could not load enquiries').status).toBe(503);
});

it('keeps unexpected failures private and returns the supplied message', async () => {
  const response = adminDataError(new Error('connection reset'), 'Could not load enquiries');
  expect(response.status).toBe(500);
  await expect(response.json()).resolves.toEqual({ error: 'Could not load enquiries' });
  expect(json).toHaveBeenCalledWith({ error: 'Could not load enquiries' }, {
    status: 500,
    headers: { 'Cache-Control': 'private, no-store' },
  });
});
