const mockPrisma = {
  discoveryNotificationPreference: { findMany: jest.fn() },
  businessFollow: { findMany: jest.fn() },
  makerItem: { findMany: jest.fn() },
  discoveryEvent: { deleteMany: jest.fn() },
};
const mockSendEmail = jest.fn();

jest.mock('@/lib/prisma', () => ({ __esModule: true, default: mockPrisma }));
jest.mock('@/lib/services/mailService', () => ({ sendEmail: mockSendEmail }));

import { queueDiscoveryDigests } from '@/lib/services/discoveryDigestService';
import { absoluteUrl } from '@/lib/config/site';

const now = new Date('2026-12-09T12:00:00.000Z');
const digestSince = new Date('2026-12-01T08:00:00.000Z');
const preference = {
  userId: 'user-1',
  digestSince,
  user: { email: 'member@example.com' },
};
const follow = {
  supplierId: 'supplier-1',
  createdAt: new Date('2026-11-01T00:00:00.000Z'),
};
const update = {
  supplierId: 'supplier-1',
  firstPublishedAt: new Date('2026-12-08T00:00:00.000Z'),
};

beforeEach(() => {
  jest.clearAllMocks();
  mockPrisma.discoveryNotificationPreference.findMany.mockReset();
  mockPrisma.businessFollow.findMany.mockReset();
  mockPrisma.makerItem.findMany.mockReset();
  mockPrisma.discoveryEvent.deleteMany.mockReset();

  mockPrisma.discoveryNotificationPreference.findMany.mockResolvedValue([preference]);
  mockPrisma.businessFollow.findMany.mockResolvedValue([follow]);
  mockPrisma.makerItem.findMany.mockResolvedValue([update]);
  mockPrisma.discoveryEvent.deleteMany.mockResolvedValue({ count: 0 });
  mockSendEmail.mockResolvedValue({ id: 'email-1' });
});

it('queues one deduplicated digest for a consenting follower with a new product', async () => {
  const result = await queueDiscoveryDigests(now);

  expect(result).toEqual({ eligibleQueued: 1 });
  const feedUrl = absoluteUrl('/following');
  const preferencesUrl = absoluteUrl('/profile/notifications');
  const dedupeKey = `discovery-digest:user-1:${encodeURIComponent(digestSince.toISOString())}:2026-12-07`;

  expect(mockSendEmail).toHaveBeenCalledWith(
    'member@example.com',
    'Your FreshPick discovery digest',
    `<p>New products are available from businesses you follow.</p><p><a href="${feedUrl}">See your following feed</a></p><p><a href="${preferencesUrl}">Manage email preferences or unsubscribe</a></p>`,
    `See new products: ${feedUrl}\nManage preferences: ${preferencesUrl}`,
    { dedupeKey },
  );
  expect(mockPrisma.discoveryEvent.deleteMany).toHaveBeenCalledWith({
    where: { createdAt: { lt: new Date(now.getTime() - 90 * 86400000) } },
  });
});

it('does not queue a digest when the account follows no public makers', async () => {
  mockPrisma.businessFollow.findMany.mockResolvedValue([]);

  expect(await queueDiscoveryDigests(now)).toEqual({ eligibleQueued: 0 });
  expect(mockPrisma.makerItem.findMany).not.toHaveBeenCalled();
  expect(mockSendEmail).not.toHaveBeenCalled();
  expect(mockPrisma.discoveryEvent.deleteMany).toHaveBeenCalledTimes(1);
});

it('ignores products first published before the follower started following the maker', async () => {
  mockPrisma.businessFollow.findMany.mockResolvedValue([
    { ...follow, createdAt: new Date('2026-12-08T00:00:00.000Z') },
  ]);
  mockPrisma.makerItem.findMany.mockResolvedValue([
    { ...update, firstPublishedAt: new Date('2026-12-07T00:00:00.000Z') },
  ]);

  expect(await queueDiscoveryDigests(now)).toEqual({ eligibleQueued: 0 });
  expect(mockSendEmail).not.toHaveBeenCalled();
});

it('walks preference pages with a userId cursor and skips rows without consent or email', async () => {
  const firstPage = Array.from({ length: 100 }, (_, index) => ({
    userId: `user-${String(index).padStart(3, '0')}`,
    digestSince: null,
    user: { email: null },
  }));
  mockPrisma.discoveryNotificationPreference.findMany
    .mockResolvedValueOnce(firstPage)
    .mockResolvedValueOnce([{ userId: 'user-100', digestSince: null, user: { email: null } }]);

  expect(await queueDiscoveryDigests(now)).toEqual({ eligibleQueued: 0 });
  expect(mockPrisma.discoveryNotificationPreference.findMany).toHaveBeenCalledTimes(2);
  expect(mockPrisma.discoveryNotificationPreference.findMany.mock.calls[1][0]).toEqual(
    expect.objectContaining({
      where: expect.objectContaining({ userId: { gt: 'user-099' } }),
      take: 100,
    }),
  );
  expect(mockSendEmail).not.toHaveBeenCalled();
  expect(mockPrisma.discoveryEvent.deleteMany).toHaveBeenCalledTimes(1);
});
