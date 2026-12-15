const mockProcessRecurringOrders = jest.fn();
const mockProcessDueSubscriptions = jest.fn();

jest.mock('@/lib/services/recurringOrderService', () => ({
  RecurringOrderService: { processRecurringOrders: mockProcessRecurringOrders },
}));
jest.mock('@/lib/services/subscriptionDeliveryService', () => ({
  SubscriptionDeliveryService: { processDueSubscriptions: mockProcessDueSubscriptions },
}));

import handler, { config } from '@/netlify/functions/process-recurring-orders';

let infoSpy: jest.SpyInstance;

beforeEach(() => {
  jest.clearAllMocks();
  mockProcessRecurringOrders.mockResolvedValue({
    processed: 2,
    created: 2,
    errors: [],
  });
  mockProcessDueSubscriptions.mockResolvedValue({
    processed: 3,
    created: 3,
    errors: [],
  });
  infoSpy = jest.spyOn(console, 'info').mockImplementation(() => {});
});

afterEach(() => {
  infoSpy.mockRestore();
});

describe('process-recurring-orders scheduled function', () => {
  it('runs every 15 minutes', () => {
    expect(config).toEqual({ schedule: '*/15 * * * *' });
  });

  it('invokes both recurring orders and subscription deliveries', async () => {
    const response = await handler();

    expect(mockProcessRecurringOrders).toHaveBeenCalledTimes(1);
    expect(mockProcessRecurringOrders).toHaveBeenCalledWith();
    expect(mockProcessDueSubscriptions).toHaveBeenCalledTimes(1);
    expect(mockProcessDueSubscriptions).toHaveBeenCalledWith();

    const payload = {
      recurringOrders: { processed: 2, created: 2, errors: [] },
      subscriptions: { processed: 3, created: 3, errors: [] },
    };
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual(payload);
    expect(infoSpy).toHaveBeenCalledWith(JSON.stringify(payload));
  });

  it('reports empty runs for both services', async () => {
    mockProcessRecurringOrders.mockResolvedValue({ processed: 0, created: 0, errors: [] });
    mockProcessDueSubscriptions.mockResolvedValue({ processed: 0, created: 0, errors: [] });

    const response = await handler();

    expect(await response.json()).toEqual({
      recurringOrders: { processed: 0, created: 0, errors: [] },
      subscriptions: { processed: 0, created: 0, errors: [] },
    });
  });

  it('invokes both services and surfaces a recurring-order failure', async () => {
    mockProcessRecurringOrders.mockRejectedValue(new Error('recurring processing failed'));

    await expect(handler()).rejects.toThrow('recurring processing failed');

    expect(mockProcessRecurringOrders).toHaveBeenCalledTimes(1);
    expect(mockProcessDueSubscriptions).toHaveBeenCalledTimes(1);
    expect(infoSpy).not.toHaveBeenCalled();
  });

  it('invokes both services and surfaces a subscription-delivery failure', async () => {
    mockProcessDueSubscriptions.mockRejectedValue(new Error('subscription delivery failed'));

    await expect(handler()).rejects.toThrow('subscription delivery failed');

    expect(mockProcessRecurringOrders).toHaveBeenCalledTimes(1);
    expect(mockProcessDueSubscriptions).toHaveBeenCalledTimes(1);
    expect(infoSpy).not.toHaveBeenCalled();
  });
});
