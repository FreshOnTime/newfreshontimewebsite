process.env.BACKEND_DOMAIN = 'https://backend.freshpick.test';

type SkuRoute = (
  request: Request,
  context: { params: Promise<{ sku: string }> },
) => Promise<Response>;

let GET: SkuRoute;
let fetchSpy: jest.SpyInstance;
const fetchMock = jest.fn();

beforeAll(async () => {
  fetchSpy = jest.spyOn(global, 'fetch').mockImplementation((input, init) => fetchMock(input, init));
  const route = await import('@/app/api/products/exists/[sku]/route');
  GET = route.GET as unknown as SkuRoute;
});

afterAll(() => {
  fetchSpy.mockRestore();
  delete process.env.BACKEND_DOMAIN;
});

beforeEach(() => {
  jest.clearAllMocks();
  fetchMock.mockReset();
});

function request() {
  return {
    headers: new Headers({ Authorization: 'Bearer customer-token' }),
  } as Request;
}

const context = (sku: string) => ({ params: Promise.resolve({ sku }) });

describe('GET /api/products/exists/[sku]', () => {
  it('rejects an empty SKU without calling the backend', async () => {
    const response = await GET(request(), context(''));

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ message: 'SKU parameter is required' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('passes through a backend rejection and its diagnostic text', async () => {
    fetchMock.mockResolvedValue({
      ok: false,
      status: 422,
      statusText: 'Unprocessable Entity',
      text: async () => 'invalid sku format',
    });

    const response = await GET(request(), context('SKU-1'));

    expect(response.status).toBe(422);
    expect(await response.json()).toEqual({ message: 'Backend error: invalid sku format' });
    expect(fetchMock).toHaveBeenCalledWith(
      'https://backend.freshpick.test/api/products/exists/SKU-1',
      expect.objectContaining({
        method: 'GET',
        headers: expect.objectContaining({ Authorization: 'Bearer customer-token' }),
      }),
    );
  });

  it('returns the backend SKU result on success', async () => {
    const payload = { success: true, message: 'SKU check complete', data: true };
    fetchMock.mockResolvedValue({ ok: true, json: async () => payload });

    const response = await GET(request(), context('SKU-1'));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(payload);
  });

  it('reports a network failure as a server error', async () => {
    fetchMock.mockRejectedValue(new Error('network unavailable'));

    const response = await GET(request(), context('SKU-1'));

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ message: 'network unavailable' });
  });
});
