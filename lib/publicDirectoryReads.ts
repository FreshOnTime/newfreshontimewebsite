// Share only concurrent, identical public reads. A completed result must never
// survive a moderation change, so there is no time-based or persistent cache.
export function concurrentReads() {
  const pending = new Map<string, Promise<unknown>>();
  return function share<T>(key: string, read: () => Promise<T>): Promise<T> {
    const existing = pending.get(key);
    if (existing) return existing as Promise<T>;
    if (pending.size >= 256) return read();
    const request = read().finally(() => pending.delete(key));
    pending.set(key, request);
    return request;
  };
}
