import prisma from '@/lib/prisma';
import { findDirectoryListings } from '@/lib/directoryListings';

jest.mock('@/lib/prisma', () => ({ __esModule: true, default: {
  supplier: { count: jest.fn(), findMany: jest.fn() },
  discoveryProspect: { count: jest.fn(), findMany: jest.fn() },
} }));

const supplier = prisma.supplier as unknown as { count: jest.Mock; findMany: jest.Mock };
const prospect = prisma.discoveryProspect as unknown as { count: jest.Mock; findMany: jest.Mock };
const day = (n: number) => new Date(Date.UTC(2026, 0, n));
const page = (id: string, name: string, at = 1) => ({ id, name, makerHandle: id, createdAt: day(at), makerWhatsApp: null, requestOptions: [] });
const listing = (id: string, name: string, at = 1) => ({ id, name, category: 'Café', createdAt: day(at), whatsapp: '+94771234567', requestOptions: ['orders'] });

beforeEach(() => {
  jest.resetAllMocks();
  supplier.findMany.mockResolvedValue([]);
  prospect.findMany.mockResolvedValue([]);
  supplier.count.mockResolvedValue(0);
  prospect.count.mockResolvedValue(0);
});

it('never queries a table that the view leaves out', async () => {
  prospect.count.mockResolvedValue(5);
  await findDirectoryListings({ suppliers: {}, prospects: null, page: 1 });
  expect(prospect.count).not.toHaveBeenCalled();
  expect(prospect.findMany).not.toHaveBeenCalled();
});

it('counts both kinds and continues a page from owner-managed into independent listings', async () => {
  supplier.count.mockResolvedValue(30);
  prospect.count.mockResolvedValue(40);
  supplier.findMany.mockResolvedValue(Array.from({ length: 6 }, (_, i) => page('s' + i, 'S' + i)));
  const result = await findDirectoryListings({ suppliers: {}, prospects: {}, page: 2 });
  expect(result.total).toBe(70);
  expect(supplier.findMany).toHaveBeenCalledWith(expect.objectContaining({ skip: 24, take: 6 }));
  expect(prospect.findMany).toHaveBeenCalledWith(expect.objectContaining({ skip: 0, take: 18 }));
});

it('skips owner-managed pages once they have all been shown', async () => {
  supplier.count.mockResolvedValue(3);
  prospect.count.mockResolvedValue(60);
  await findDirectoryListings({ suppliers: {}, prospects: {}, page: 2 });
  expect(supplier.findMany).not.toHaveBeenCalled();
  expect(prospect.findMany).toHaveBeenCalledWith(expect.objectContaining({ skip: 21, take: 24 }));
});

it('interleaves both kinds by date or name, and by ownership otherwise', async () => {
  supplier.count.mockResolvedValue(1);
  prospect.count.mockResolvedValue(1);
  supplier.findMany.mockResolvedValue([page('owned', 'Zebra Café', 1)]);
  prospect.findMany.mockResolvedValue([listing('free', 'Apple Café', 9)]);
  const ids = async (sort?: 'name' | 'newest') => (await findDirectoryListings({ suppliers: {}, prospects: {}, sort, page: 1 })).listings.map(l => l.id);
  expect(await ids()).toEqual(['owned', 'free']);
  expect(await ids('name')).toEqual(['free', 'owned']);
  expect(await ids('newest')).toEqual(['free', 'owned']);
});

it('keeps the results it could load and reports the failure', async () => {
  prospect.count.mockResolvedValue(1);
  prospect.findMany.mockResolvedValue([listing('free', 'Apple Café')]);
  supplier.count.mockRejectedValue(new Error('down'));
  supplier.findMany.mockRejectedValue(new Error('down'));
  const result = await findDirectoryListings({ suppliers: {}, prospects: {}, page: 1 });
  expect(result.listings.map(l => l.id)).toEqual(['free']);
  expect(result.total).toBeUndefined();
  expect(result.error).toBeInstanceOf(Error);
});

it('never passes a WhatsApp number to the card', async () => {
  prospect.count.mockResolvedValue(1);
  prospect.findMany.mockResolvedValue([listing('free', 'Apple Café')]);
  const [card] = (await findDirectoryListings({ suppliers: null, prospects: {}, page: 1 })).listings;
  expect(card.options).toEqual(['orders']);
  expect(JSON.stringify(card)).not.toContain('771234567');
});
