import { GET } from '@/app/api/healthz/route';
import prisma from '@/lib/prisma';

jest.mock('@/lib/prisma', () => ({
  __esModule: true,
  default: { $queryRaw: jest.fn() },
}));

const queryRaw = (prisma as unknown as { $queryRaw: jest.Mock }).$queryRaw;

beforeEach(() => {
  jest.clearAllMocks();
});

describe('GET /api/healthz', () => {
  it('reports ready only after a successful database round trip', async () => {
    queryRaw.mockResolvedValue([{ '?column?': 1 }]);

    const response = await GET();

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ status: 'ok' });
    expect(queryRaw).toHaveBeenCalledTimes(1);
    expect(String(queryRaw.mock.calls[0][0])).toContain('SELECT 1');
  });

  it('reports unavailable without exposing database details when the probe fails', async () => {
    queryRaw.mockRejectedValue(new Error('connection refused by internal-host'));

    const response = await GET();
    const body = await response.json();

    expect(response.status).toBe(503);
    expect(body).toEqual({ status: 'unavailable' });
    expect(JSON.stringify(body)).not.toContain('internal-host');
  });
});
