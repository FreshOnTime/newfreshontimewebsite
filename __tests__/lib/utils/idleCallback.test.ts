import { scheduleIdleTask } from '@/lib/utils/idleCallback';

type TestWindow = {
  requestIdleCallback?: (
    callback: () => void,
    options?: { timeout?: number }
  ) => number;
  cancelIdleCallback?: (id: number) => void;
};

const testGlobal = global as unknown as { window?: TestWindow };

afterEach(() => {
  delete testGlobal.window;
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe('scheduleIdleTask without a browser window', () => {
  it('runs the task synchronously in a server environment', () => {
    expect(typeof window).toBe('undefined');
    const task = jest.fn();

    const scheduled = scheduleIdleTask(task);

    expect(task).toHaveBeenCalledTimes(1);
    expect(() => scheduled.cancel()).not.toThrow();
    expect(task).toHaveBeenCalledTimes(1);
  });
});

describe('scheduleIdleTask with requestIdleCallback', () => {
  it('defers to requestIdleCallback with the configured timeout and cancels by id', () => {
    let idleCallback: (() => void) | undefined;
    const requestIdleCallback = jest.fn((callback: () => void) => {
      idleCallback = callback;
      return 77;
    });
    const cancelIdleCallback = jest.fn();
    testGlobal.window = { requestIdleCallback, cancelIdleCallback };
    const task = jest.fn();

    const scheduled = scheduleIdleTask(task, { timeout: 2500 });

    expect(requestIdleCallback).toHaveBeenCalledWith(expect.any(Function), { timeout: 2500 });
    expect(task).not.toHaveBeenCalled();

    idleCallback!();

    expect(task).toHaveBeenCalledTimes(1);

    scheduled.cancel();
    expect(cancelIdleCallback).toHaveBeenCalledWith(77);
  });

  it('uses the default timeout of 1500ms', () => {
    const requestIdleCallback = jest.fn(() => 1);
    testGlobal.window = { requestIdleCallback, cancelIdleCallback: jest.fn() };

    scheduleIdleTask(jest.fn());

    expect(requestIdleCallback).toHaveBeenCalledWith(expect.any(Function), { timeout: 1500 });
  });

  it('can cancel before the browser invokes the idle callback', () => {
    const requestIdleCallback = jest.fn(() => 12);
    const cancelIdleCallback = jest.fn();
    testGlobal.window = { requestIdleCallback, cancelIdleCallback };
    const task = jest.fn();

    const scheduled = scheduleIdleTask(task);
    scheduled.cancel();

    expect(task).not.toHaveBeenCalled();
    expect(cancelIdleCallback).toHaveBeenCalledWith(12);
  });

  it('does not throw when cancelIdleCallback is unavailable', () => {
    testGlobal.window = { requestIdleCallback: jest.fn(() => 4) };
    const scheduled = scheduleIdleTask(jest.fn());

    expect(() => scheduled.cancel()).not.toThrow();
  });

  it('does not schedule a fallback timer when requestIdleCallback exists', () => {
    jest.useFakeTimers();
    testGlobal.window = {
      requestIdleCallback: jest.fn(() => 3),
      cancelIdleCallback: jest.fn(),
    };
    const task = jest.fn();

    scheduleIdleTask(task, { fallbackDelayMs: 10 });

    jest.advanceTimersByTime(1000);
    expect(task).not.toHaveBeenCalled();
  });
});

describe('scheduleIdleTask fallback timeout', () => {
  it('waits the default fallback delay when requestIdleCallback is absent', () => {
    jest.useFakeTimers();
    testGlobal.window = {};
    const task = jest.fn();

    scheduleIdleTask(task);

    jest.advanceTimersByTime(1199);
    expect(task).not.toHaveBeenCalled();
    jest.advanceTimersByTime(1);
    expect(task).toHaveBeenCalledTimes(1);
  });

  it('honours a custom fallback delay', () => {
    jest.useFakeTimers();
    testGlobal.window = {};
    const task = jest.fn();

    scheduleIdleTask(task, { fallbackDelayMs: 400 });

    jest.advanceTimersByTime(399);
    expect(task).not.toHaveBeenCalled();
    jest.advanceTimersByTime(1);
    expect(task).toHaveBeenCalledTimes(1);
  });

  it('clears the fallback timer when cancelled', () => {
    jest.useFakeTimers();
    testGlobal.window = {};
    const task = jest.fn();

    const scheduled = scheduleIdleTask(task, { fallbackDelayMs: 200 });
    expect(jest.getTimerCount()).toBe(1);

    scheduled.cancel();

    expect(jest.getTimerCount()).toBe(0);
    jest.advanceTimersByTime(1000);
    expect(task).not.toHaveBeenCalled();
  });
});
