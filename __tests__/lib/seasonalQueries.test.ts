jest.mock('react', () => ({ cache: (fn: unknown) => fn }));

const mockPrisma = { makerItem: { findMany: jest.fn() } };
jest.mock('@/lib/prisma', () => ({ __esModule: true, default: mockPrisma }));

import { seasonalTopics } from '@/lib/seasonalDiscovery';
import { seasonalItems } from '@/lib/seasonalQueries';

beforeEach(() => {
  jest.clearAllMocks();
  mockPrisma.makerItem.findMany.mockResolvedValue([]);
});

it('queries public maker items across all seasonal terms by default', async () => {
  await expect(seasonalItems()).resolves.toEqual([]);

  const args = mockPrisma.makerItem.findMany.mock.calls[0][0];
  expect(args.where).toMatchObject({
    published: true,
    moderationBlocked: false,
    supplier: { status: 'active', applicationStatus: 'approved', makerPublished: true },
  });
  const terms = [...new Set(seasonalTopics.flatMap(topic => topic.terms))];
  expect(args.where.OR).toHaveLength(terms.length * 2);
  expect(args.select).toMatchObject({
    id: true,
    slug: true,
    contactWhatsApp: true,
    supplier: { select: { name: true, makerHandle: true, makerTown: true } },
  });
  expect(args.orderBy).toEqual([
    { firstPublishedAt: { sort: 'desc', nulls: 'last' } },
    { id: 'asc' },
  ]);
  expect(args.take).toBe(8);
});

it('narrows the match terms and limit to an explicit topic', async () => {
  const topic = seasonalTopics[1];
  mockPrisma.makerItem.findMany.mockResolvedValue([{ id: 'item-1' }]);

  await expect(seasonalItems(topic, 3)).resolves.toEqual([{ id: 'item-1' }]);

  const args = mockPrisma.makerItem.findMany.mock.calls[0][0];
  const expectedTerms = topic.terms.flatMap(term => [
    { name: { contains: term, mode: 'insensitive' } },
    { description: { contains: term, mode: 'insensitive' } },
  ]);
  expect(args.where.OR).toEqual(expectedTerms);
  expect(args.take).toBe(3);
});

it('degrades to no items when the listing query fails', async () => {
  mockPrisma.makerItem.findMany.mockRejectedValue(new Error('database unavailable'));

  await expect(seasonalItems()).resolves.toBeNull();
});
