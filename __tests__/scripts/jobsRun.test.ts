const mockDisconnect = jest.fn();
const mockProcessRecurringOrders = jest.fn();
const mockProcessDueSubscriptions = jest.fn();
const mockProcessEmailOutbox = jest.fn();
const mockQueueDiscoveryDigests = jest.fn();

jest.mock('@/lib/prisma', () => ({
  __esModule: true,
  default: { $disconnect: mockDisconnect },
}));
jest.mock('@/lib/services/recurringOrderService', () => ({
  RecurringOrderService: { processRecurringOrders: mockProcessRecurringOrders },
}));
jest.mock('@/lib/services/subscriptionDeliveryService', () => ({
  SubscriptionDeliveryService: { processDueSubscriptions: mockProcessDueSubscriptions },
}));
jest.mock('@/lib/services/emailOutboxService', () => ({
  processEmailOutbox: mockProcessEmailOutbox,
}));
jest.mock('@/lib/services/discoveryDigestService', () => ({
  queueDiscoveryDigests: mockQueueDiscoveryDigests,
}));

const originalArgv = process.argv;
const originalExitCode = process.exitCode;
const originalDatabaseUrl = process.env.DATABASE_URL;

let infoSpy: jest.SpyInstance;
let errorSpy: jest.SpyInstance;

async function runJob(job?: string) {
  process.argv = ['node', 'scripts/jobs/run', ...(job === undefined ? [] : [job])];
  jest.resetModules();
  jest.isolateModules(() => {
    // The jobs entrypoint is CommonJS and is loaded fresh inside the isolated module.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    require('../../scripts/jobs/run');
  });
  // Let the fire-and-forget main().catch().finally() chain settle.
  await new Promise<void>((resolve) => setImmediate(resolve));
  await new Promise<void>((resolve) => setImmediate(resolve));
}

function infoPayload(): Record<string, unknown> {
  expect(infoSpy).toHaveBeenCalled();
  return JSON.parse(String(infoSpy.mock.calls[0][0])) as Record<string, unknown>;
}

beforeEach(() => {
  jest.clearAllMocks();
  mockDisconnect.mockResolvedValue(undefined);
  mockProcessRecurringOrders.mockResolvedValue({ processed: 2, created: 2, errors: [] });
  mockProcessDueSubscriptions.mockResolvedValue({ processed: 1, created: 1, errors: [] });
  mockProcessEmailOutbox.mockResolvedValue({ sent: 2, failed: 0 });
  mockQueueDiscoveryDigests.mockResolvedValue({ eligibleQueued: 1 });
  process.env.DATABASE_URL = originalDatabaseUrl;
  process.exitCode = undefined;
  infoSpy = jest.spyOn(console, 'info').mockImplementation(() => {});
  errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  infoSpy.mockRestore();
  errorSpy.mockRestore();
  process.argv = originalArgv;
  process.exitCode = originalExitCode;
  if (originalDatabaseUrl === undefined) delete process.env.DATABASE_URL;
  else process.env.DATABASE_URL = originalDatabaseUrl;
});

describe('scheduled jobs runner', () => {
  it.each([undefined, 'unknown-job'])(
    'exits non-zero for a missing or unknown command (%s)',
    async (job) => {
      await runJob(job);

      expect(process.exitCode).toBe(1);
      expect(mockProcessRecurringOrders).not.toHaveBeenCalled();
      expect(mockProcessDueSubscriptions).not.toHaveBeenCalled();
      expect(mockProcessEmailOutbox).not.toHaveBeenCalled();
      expect(mockQueueDiscoveryDigests).not.toHaveBeenCalled();
      expect(errorSpy).toHaveBeenCalledWith('FreshPick scheduled job failed', 'Error');
      expect(mockDisconnect).toHaveBeenCalledTimes(1);
      expect(infoSpy).not.toHaveBeenCalled();
    }
  );

  it('dispatches the recurring job to both delivery services', async () => {
    await runJob('recurring');

    expect(mockProcessRecurringOrders).toHaveBeenCalledTimes(1);
    expect(mockProcessDueSubscriptions).toHaveBeenCalledTimes(1);
    expect(mockProcessEmailOutbox).not.toHaveBeenCalled();
    expect(mockQueueDiscoveryDigests).not.toHaveBeenCalled();
    expect(process.exitCode).toBeUndefined();
    expect(infoPayload()).toEqual({
      job: 'recurring',
      recurringOrders: { processed: 2, created: 2, errors: [] },
      subscriptions: { processed: 1, created: 1, errors: [] },
    });
    expect(mockDisconnect).toHaveBeenCalledTimes(1);
  });

  it('waits for both recurring services and exits non-zero when one fails', async () => {
    mockProcessRecurringOrders.mockRejectedValue(new Error('recurring failed'));

    await runJob('recurring');

    expect(mockProcessRecurringOrders).toHaveBeenCalledTimes(1);
    expect(mockProcessDueSubscriptions).toHaveBeenCalledTimes(1);
    expect(process.exitCode).toBe(1);
    expect(infoPayload()).toEqual({
      job: 'recurring',
      recurringOrders: { failed: true },
      subscriptions: { processed: 1, created: 1, errors: [] },
    });
    expect(errorSpy).toHaveBeenCalledWith('FreshPick scheduled job failed', 'Error');
    expect(mockDisconnect).toHaveBeenCalledTimes(1);
  });

  it('exits non-zero when subscription delivery fails even if recurring orders succeed', async () => {
    mockProcessDueSubscriptions.mockRejectedValue(new Error('subscriptions failed'));

    await runJob('recurring');

    expect(process.exitCode).toBe(1);
    expect(infoPayload()).toEqual({
      job: 'recurring',
      recurringOrders: { processed: 2, created: 2, errors: [] },
      subscriptions: { failed: true },
    });
    expect(errorSpy).toHaveBeenCalledWith('FreshPick scheduled job failed', 'Error');
  });

  it('dispatches the outbox subcommand without running delivery jobs', async () => {
    await runJob('outbox');

    expect(mockProcessEmailOutbox).toHaveBeenCalledTimes(1);
    expect(mockProcessEmailOutbox).toHaveBeenCalledWith();
    expect(mockProcessRecurringOrders).not.toHaveBeenCalled();
    expect(mockProcessDueSubscriptions).not.toHaveBeenCalled();
    expect(mockQueueDiscoveryDigests).not.toHaveBeenCalled();
    expect(process.exitCode).toBeUndefined();
    expect(infoPayload()).toEqual({
      job: 'outbox',
      result: { sent: 2, failed: 0 },
    });
    expect(mockDisconnect).toHaveBeenCalledTimes(1);
  });

  it('exits non-zero when outbox processing fails', async () => {
    mockProcessEmailOutbox.mockRejectedValue(new Error('provider unavailable'));

    await runJob('outbox');

    expect(process.exitCode).toBe(1);
    expect(errorSpy).toHaveBeenCalledWith('FreshPick scheduled job failed', 'Error');
    expect(mockDisconnect).toHaveBeenCalledTimes(1);
  });

  it('dispatches the discovery-digest subcommand', async () => {
    await runJob('discovery-digest');

    expect(mockQueueDiscoveryDigests).toHaveBeenCalledTimes(1);
    expect(mockProcessRecurringOrders).not.toHaveBeenCalled();
    expect(mockProcessDueSubscriptions).not.toHaveBeenCalled();
    expect(mockProcessEmailOutbox).not.toHaveBeenCalled();
    expect(process.exitCode).toBeUndefined();
    expect(infoPayload()).toEqual({
      job: 'discovery-digest',
      result: { eligibleQueued: 1 },
    });
    expect(mockDisconnect).toHaveBeenCalledTimes(1);
  });

  it('requires DATABASE_URL before dispatching any job', async () => {
    delete process.env.DATABASE_URL;

    await runJob('recurring');

    expect(process.exitCode).toBe(1);
    expect(mockProcessRecurringOrders).not.toHaveBeenCalled();
    expect(mockProcessDueSubscriptions).not.toHaveBeenCalled();
    expect(mockProcessEmailOutbox).not.toHaveBeenCalled();
    expect(errorSpy).toHaveBeenCalledWith('FreshPick scheduled job failed', 'Error');
    expect(mockDisconnect).toHaveBeenCalledTimes(1);
  });
});
