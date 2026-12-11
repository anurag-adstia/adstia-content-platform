import { beforeEach, describe, expect, it, vi } from 'vitest';

const store = new Map<string, string>();
let client: unknown = null;
vi.mock('./redis', () => ({ redis: () => client }));

const { cached, dropCached } = await import('./sharedCache');

const fakeRedis = (overrides: Record<string, unknown> = {}) => ({
  get: vi.fn(async (key: string) => store.get(key) ?? null),
  set: vi.fn(async (key: string, value: string) => void store.set(key, value)),
  del: vi.fn(async (...keys: string[]) => keys.filter((key) => store.delete(key)).length),
  ...overrides,
});

describe('cached', () => {
  beforeEach(() => {
    store.clear();
    client = null;
  });

  it('reads directly when Redis is off', async () => {
    const load = vi.fn(async () => [1, 2]);
    expect(await cached('k', 60, load)).toEqual([1, 2]);
    expect(await cached('k', 60, load)).toEqual([1, 2]);
    expect(load).toHaveBeenCalledTimes(2);
  });

  it('loads once, then serves the cached copy until dropped', async () => {
    client = fakeRedis();
    const load = vi.fn(async () => ({ name: 'A' }));
    expect(await cached('k', 60, load)).toEqual({ name: 'A' });
    await Promise.resolve();
    expect(await cached('k', 60, load)).toEqual({ name: 'A' });
    expect(load).toHaveBeenCalledTimes(1);
    await dropCached('k');
    expect(await cached('k', 60, load)).toEqual({ name: 'A' });
    expect(load).toHaveBeenCalledTimes(2);
  });

  it('falls back to the database when Redis fails', async () => {
    client = fakeRedis({ get: vi.fn(async () => Promise.reject(new Error('down'))) });
    const load = vi.fn(async () => 'fresh');
    expect(await cached('k', 60, load)).toBe('fresh');
  });

  it('does not wait on a slow Redis', async () => {
    client = fakeRedis({ get: vi.fn(() => new Promise(() => {})) });
    const started = Date.now();
    expect(await cached('k', 60, async () => 'fresh')).toBe('fresh');
    expect(Date.now() - started).toBeLessThan(1000);
  });

  it('replaces an unreadable entry', async () => {
    client = fakeRedis();
    store.set('cache:k', '{not json');
    expect(await cached('k', 60, async () => 'fresh')).toBe('fresh');
  });
});
