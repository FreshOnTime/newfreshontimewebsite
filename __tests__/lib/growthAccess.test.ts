const mockPrisma = { user: { findUnique: jest.fn() } };
jest.mock('@/lib/prisma', () => ({ __esModule: true, default: mockPrisma }));

import { approvedGrowthSupplier, growthReply } from '@/lib/growthAccess';

const supplier = {
  id: 's1',
  name: 'Green Farm',
  makerHandle: 'green-farm',
  status: 'active',
  applicationStatus: 'approved',
};

beforeEach(() => {
  jest.clearAllMocks();
});

it('does not query for accounts outside the supplier role', async () => {
  await expect(approvedGrowthSupplier('u1', 'customer')).resolves.toBeNull();
  expect(mockPrisma.user.findUnique).not.toHaveBeenCalled();
});

it('returns only active, approved suppliers with a minimal projection', async () => {
  mockPrisma.user.findUnique.mockResolvedValue({ supplier });
  await expect(approvedGrowthSupplier('u1', 'supplier')).resolves.toEqual(supplier);
  expect(mockPrisma.user.findUnique).toHaveBeenCalledWith({
    where: { id: 'u1' },
    select: {
      supplier: {
        select: { id: true, name: true, makerHandle: true, status: true, applicationStatus: true },
      },
    },
  });

  mockPrisma.user.findUnique.mockResolvedValue({ supplier: { ...supplier, status: 'pending' } });
  await expect(approvedGrowthSupplier('u1', 'supplier')).resolves.toBeNull();
});

it('returns JSON that intermediaries must not cache', async () => {
  const response = growthReply({ ok: true }, 201);
  expect(response.status).toBe(201);
  expect(response.headers.get('Cache-Control')).toBe('private, no-store');
  await expect(response.json()).resolves.toEqual({ ok: true });
});
