import handler, { config } from '@/netlify/functions/process-email-outbox';
import { processEmailOutbox } from '@/lib/services/emailOutboxService';

jest.mock('@/lib/services/emailOutboxService', () => ({
  processEmailOutbox: jest.fn(),
}));

const runOutbox = processEmailOutbox as jest.MockedFunction<typeof processEmailOutbox>;

let infoSpy: jest.SpyInstance;

beforeEach(() => {
  jest.clearAllMocks();
  infoSpy = jest.spyOn(console, 'info').mockImplementation(() => {});
});

afterEach(() => {
  infoSpy.mockRestore();
});

describe('process-email-outbox scheduled function', () => {
  it('runs every minute', () => {
    expect(config).toEqual({ schedule: '* * * * *' });
  });

  it('processes the outbox and returns the delivery counts', async () => {
    runOutbox.mockResolvedValue({ sent: 2, failed: 1 });

    const response = await handler();

    expect(runOutbox).toHaveBeenCalledTimes(1);
    expect(runOutbox).toHaveBeenCalledWith();
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ sent: 2, failed: 1 });
    expect(infoSpy).toHaveBeenCalledWith(JSON.stringify({ sent: 2, failed: 1 }));
  });

  it('reports an empty outbox without inventing work', async () => {
    runOutbox.mockResolvedValue({ sent: 0, failed: 0 });

    const response = await handler();

    expect(await response.json()).toEqual({ sent: 0, failed: 0 });
    expect(infoSpy).toHaveBeenCalledWith(JSON.stringify({ sent: 0, failed: 0 }));
  });

  it('surfaces a service failure so the scheduler records a failed run', async () => {
    runOutbox.mockRejectedValue(new Error('Email provider is not configured'));

    await expect(handler()).rejects.toThrow('Email provider is not configured');

    expect(infoSpy).not.toHaveBeenCalled();
  });
});
