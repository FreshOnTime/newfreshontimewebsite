jest.mock('next/server', () => jest.requireActual('next/server'));
import { GET, POST } from '@/app/api/admin/seed/route';

describe('Admin seed route', () => {
  it('keeps the GET seeding endpoint disabled', async () => {
    const response = await GET();
    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ error: 'Not Found' });
  });

  it('keeps the POST seeding endpoint disabled', async () => {
    const response = await POST();
    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ error: 'Not Found' });
  });
});
