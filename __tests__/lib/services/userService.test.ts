const mockPrisma = {
  user: {
    findUnique: jest.fn(),
    findFirst: jest.fn(),
    findMany: jest.fn(),
    count: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  },
};

jest.mock('@/lib/prisma', () => ({ __esModule: true, default: mockPrisma }));

import { UserService } from '@/lib/services/userService';

const service = new UserService();
const userRow = { id: 'user-1', firstName: 'Ann', phoneNumber: '+94770000000' };

beforeEach(() => {
  jest.clearAllMocks();
});

it('requires a first name and phone number before creating a user', async () => {
  await expect(service.createUser({})).rejects.toThrow(
    'firstName and phoneNumber are required',
  );
  await expect(service.createUser({ firstName: 'Ann' })).rejects.toThrow(
    'firstName and phoneNumber are required',
  );
  expect(mockPrisma.user.create).not.toHaveBeenCalled();
});

it('creates a customer with safe defaults and serializes both id fields', async () => {
  mockPrisma.user.create.mockResolvedValue(userRow);

  const created = await service.createUser({
    firstName: 'Ann',
    phoneNumber: '+94770000000',
  });

  expect(mockPrisma.user.create).toHaveBeenCalledWith({
    data: {
      firstName: 'Ann',
      lastName: null,
      email: null,
      phoneNumber: '+94770000000',
      role: 'customer',
      passwordHash: null,
    },
  });
  expect(created).toEqual({ ...userRow, _id: 'user-1', userId: 'user-1' });
});

it('finds users by email, phone or id and returns null when absent', async () => {
  mockPrisma.user.findUnique.mockResolvedValueOnce(userRow).mockResolvedValueOnce(null);
  await expect(service.findUserByEmail('ann@example.com')).resolves.toEqual({
    ...userRow,
    _id: 'user-1',
    userId: 'user-1',
  });
  expect(mockPrisma.user.findUnique).toHaveBeenCalledWith({
    where: { email: 'ann@example.com' },
  });
  await expect(service.findUserByPhone('+94770000000')).resolves.toBeNull();

  mockPrisma.user.findFirst.mockResolvedValue(userRow);
  await expect(service.findUserById('+94770000000')).resolves.toMatchObject({
    _id: 'user-1',
    userId: 'user-1',
  });
  expect(mockPrisma.user.findFirst).toHaveBeenCalledWith({
    where: { OR: [{ id: '+94770000000' }, { phoneNumber: '+94770000000' }] },
  });
});

it('returns null for an unknown user and updates only supplied fields otherwise', async () => {
  mockPrisma.user.findFirst.mockResolvedValueOnce(null);
  await expect(service.updateUser('missing', { firstName: 'New' })).resolves.toBeNull();
  expect(mockPrisma.user.update).not.toHaveBeenCalled();

  mockPrisma.user.findFirst.mockResolvedValueOnce(userRow);
  mockPrisma.user.update.mockResolvedValue({ ...userRow, firstName: 'New' });
  const updated = await service.updateUser('+94770000000', {
    firstName: 'New',
    email: null,
  });

  expect(mockPrisma.user.findFirst).toHaveBeenLastCalledWith({
    where: { OR: [{ id: '+94770000000' }, { phoneNumber: '+94770000000' }] },
  });
  expect(mockPrisma.user.update).toHaveBeenCalledWith({
    where: { id: 'user-1' },
    data: { firstName: 'New', email: null },
  });
  expect(updated).toMatchObject({ _id: 'user-1', userId: 'user-1', firstName: 'New' });
});

it('deletes known users and paginates filtered lists', async () => {
  mockPrisma.user.findFirst.mockResolvedValueOnce(null);
  await expect(service.deleteUser('missing')).resolves.toBeNull();
  expect(mockPrisma.user.delete).not.toHaveBeenCalled();

  mockPrisma.user.findFirst.mockResolvedValueOnce(userRow);
  mockPrisma.user.delete.mockResolvedValue(userRow);
  await expect(service.deleteUser('+94770000000')).resolves.toMatchObject({
    _id: 'user-1',
    userId: 'user-1',
  });
  expect(mockPrisma.user.delete).toHaveBeenCalledWith({ where: { id: 'user-1' } });

  mockPrisma.user.findMany.mockResolvedValue([{ id: 'user-2' }]);
  mockPrisma.user.count.mockResolvedValue(3);
  const page = await service.getAllUsers(2, 5, { role: 'admin', search: 'ann' });

  expect(mockPrisma.user.findMany).toHaveBeenCalledWith({
    where: {
      role: 'admin',
      OR: [
        { firstName: { contains: 'ann', mode: 'insensitive' } },
        { lastName: { contains: 'ann', mode: 'insensitive' } },
        { email: { contains: 'ann', mode: 'insensitive' } },
        { phoneNumber: { contains: 'ann', mode: 'insensitive' } },
      ],
    },
    skip: 5,
    take: 5,
    orderBy: { createdAt: 'desc' },
  });
  expect(page).toEqual({
    users: [{ id: 'user-2', _id: 'user-2', userId: 'user-2' }],
    total: 3,
    page: 2,
    limit: 5,
  });
});
