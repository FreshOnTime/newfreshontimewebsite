jest.mock('react', () => ({ cache: (fn: unknown) => fn }));

const mockPrisma = { supplier: { findFirst: jest.fn() } };
jest.mock('@/lib/prisma', () => ({ __esModule: true, default: mockPrisma }));

import { findPublicMaker, publicItemSelect } from '@/lib/makerQueries';
import { makerSummarySelect, publicMakerWhere } from '@/lib/makers';

beforeEach(() => {
  jest.clearAllMocks();
});

it('finds only published, approved makers by handle', async () => {
  const maker = { id: 's1', name: 'Green Farm', makerHandle: 'green-farm' };
  mockPrisma.supplier.findFirst.mockResolvedValue(maker);

  await expect(findPublicMaker('green-farm')).resolves.toEqual(maker);
  expect(mockPrisma.supplier.findFirst).toHaveBeenCalledWith({
    where: { ...publicMakerWhere, makerHandle: 'green-farm' },
    select: makerSummarySelect,
  });
});

it('selects only public listing fields and contact details', () => {
  expect(Object.keys(publicItemSelect).sort()).toEqual([
    'contactEmail',
    'contactPhone',
    'contactWebsite',
    'contactWhatsApp',
    'description',
    'dietaryTags',
    'id',
    'image',
    'kind',
    'madeToOrder',
    'name',
    'price',
    'purchaseUrl',
    'slug',
  ]);
  expect(publicItemSelect).not.toHaveProperty('supplierId');
});
