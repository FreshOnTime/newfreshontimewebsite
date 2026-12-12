jest.mock('server-only', () => ({}), { virtual: true });

const mockPrisma = {
  bag: { findFirst: jest.fn(), findMany: jest.fn(), create: jest.fn(), updateMany: jest.fn(), update: jest.fn() },
  bagItem: { findUnique: jest.fn(), findMany: jest.fn(), upsert: jest.fn(), deleteMany: jest.fn() },
  product: { findFirst: jest.fn() },
  wishlistItem: { findMany: jest.fn(), upsert: jest.fn(), deleteMany: jest.fn() },
  order: { findFirst: jest.fn(), findMany: jest.fn(), create: jest.fn() },
  $transaction: jest.fn(),
};
jest.mock('@/lib/prisma', () => ({ __esModule: true, default: mockPrisma }));

const mockPrepareCheckout = jest.fn();
jest.mock('@/lib/checkoutService', () => ({ prepareCheckout: (...args: unknown[]) => mockPrepareCheckout(...args) }));
jest.mock('@/lib/mcp/oauth', () => ({ oauthProvider: () => null, oauthChallenge: jest.fn() }));

import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { registerShoppingTools } from '@/lib/mcp/shoppingTools';

const bagId = '11111111-1111-4111-8111-111111111111';
const product = {
  id: 'p1', name: 'Tomatoes', sku: 'tomato', image: null, images: [] as string[], price: 100,
  discountPercentage: 10, archived: false, stockQty: 5, slug: 'tomatoes',
};
const bag = {
  id: bagId,
  userId: 'user-1',
  name: 'Weekly groceries',
  description: null,
  tags: [] as string[],
  totalAmount: 180,
  isActive: true,
  createdAt: new Date('2026-12-01T00:00:00Z'),
  updatedAt: new Date('2026-12-01T00:00:00Z'),
  items: [{ id: 'line-1', bagId, productId: 'p1', quantity: 2, price: 90, product }],
};
const quote = {
  items: [{ productId: 'p1', name: 'Tomatoes', quantity: 2, price: 90, total: 180 }],
  subtotal: 180,
  shipping: 0,
  tax: 0,
  discount: 0,
  total: 180,
  fingerprint: 'abc',
};

type ToolResult = {
  isError?: boolean;
  content: Array<{ text?: string }>;
  structuredContent?: Record<string, unknown>;
};
type ToolHandler = (args: Record<string, unknown>) => Promise<ToolResult>;
type ToolConfig = { annotations?: Record<string, boolean> };

function harness(scopes: string[] = ['bags:read', 'bags:write', 'wishlist:read', 'wishlist:write', 'orders:read']) {
  const handlers = new Map<string, ToolHandler>();
  const configs = new Map<string, ToolConfig>();
  const server = {
    registerTool(name: string, config: ToolConfig, handler: ToolHandler) {
      handlers.set(name, handler);
      configs.set(name, config);
    },
  };
  registerShoppingTools(server as unknown as McpServer, 'user-1', 'https://freshpick.lk', scopes);
  return {
    call(name: string, args: Record<string, unknown> = {}) {
      const handler = handlers.get(name);
      if (!handler) throw new Error('Tool not registered: ' + name);
      return handler(args);
    },
    config(name: string) {
      const config = configs.get(name);
      if (!config) throw new Error('Tool not registered: ' + name);
      return config;
    },
  };
}

beforeEach(() => {
  jest.clearAllMocks();
  mockPrisma.bag.findFirst.mockResolvedValue(bag);
  mockPrisma.bag.findMany.mockResolvedValue([bag]);
  mockPrisma.bag.updateMany.mockResolvedValue({ count: 1 });
  mockPrepareCheckout.mockResolvedValue({ quote });
});

it('requires an account scope before reading and scopes bag reads to the customer', async () => {
  const blocked = await harness([]).call('list_my_bags');
  expect(blocked.isError).toBe(true);
  expect(blocked.content[0].text).toMatch(/Connect your FreshPick account/);
  expect(mockPrisma.bag.findMany).not.toHaveBeenCalled();

  const result = await harness(['bags:read']).call('list_my_bags');
  expect(mockPrisma.bag.findMany).toHaveBeenCalledWith(expect.objectContaining({
    where: { userId: 'user-1', isActive: true },
    take: 50,
  }));
  expect((result.structuredContent as { bags: Array<{ _id: string }> }).bags[0]._id).toBe(bagId);
});

it('quotes a checkout handoff without placing an order', async () => {
  const { call } = harness();

  const result = await call('get_checkout_handoff', { bagId });

  expect(result.structuredContent).toMatchObject({
    bagId,
    currency: 'LKR',
    requiresCustomerAction: true,
    orderPlaced: false,
    checkoutUrl: `https://freshpick.lk/checkout?bagId=${bagId}`,
  });
  expect(mockPrepareCheckout).toHaveBeenCalledWith([{ productId: 'p1', quantity: 2 }]);
  expect(mockPrisma.order.create).not.toHaveBeenCalled();

  mockPrisma.bag.findFirst.mockResolvedValue({ ...bag, items: [] });
  expect((await harness().call('get_checkout_handoff', { bagId })).isError).toBe(true);
});

it('soft-deletes only the customer’s own active bag', async () => {
  const { call, config } = harness();

  const result = await call('delete_bag', { bagId });

  expect(result.structuredContent).toEqual({ deleted: true, bagId });
  expect(mockPrisma.bag.updateMany).toHaveBeenCalledWith({
    where: { id: bagId, userId: 'user-1', isActive: true },
    data: { isActive: false },
  });
  expect(config('delete_bag').annotations).toMatchObject({ readOnlyHint: false, destructiveHint: true });

  mockPrisma.bag.updateMany.mockResolvedValue({ count: 0 });
  expect((await call('delete_bag', { bagId })).isError).toBe(true);
});
