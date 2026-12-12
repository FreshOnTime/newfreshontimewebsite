import { POST } from '@/app/api/products/enhance-details/route';

describe('POST /api/products/enhance-details', () => {
  it('does not pretend an unconfigured AI provider enhanced the product', async () => {
    const response = await POST();

    expect(response.status).toBe(501);
    expect(await response.json()).toEqual({
      success: false,
      message: 'AI product enhancement is not configured. Enter product details from verified source data.',
    });
  });

  it('returns the same deterministic unavailable contract without side effects', async () => {
    const first = await POST();
    const second = await POST();

    expect(first.status).toBe(501);
    expect(second.status).toBe(501);
    expect(await first.json()).toEqual(await second.json());
  });
});
