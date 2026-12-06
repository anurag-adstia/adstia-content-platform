import { Pool } from 'pg';
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_API_TEST_DATABASE_URL } from '../test/global-setup';
import { MAX_ATTEMPTS, OutboxService, type Revalidator } from './outbox.service';

/** OutboxService against a real Postgres (see src/test/global-setup.ts). */

const pool = new Pool({
  connectionString: process.env.API_TEST_DATABASE_URL ?? DEFAULT_API_TEST_DATABASE_URL,
});
afterAll(() => pool.end());

beforeEach(async () => {
  await pool.query('truncate ops.outbox restart identity');
});

const insert = async (type: string, siteId: number | null, payload: object = {}) => {
  const { rows } = await pool.query<{ id: string }>(
    'insert into ops.outbox (type, site_id, payload) values ($1, $2, $3) returning id',
    [type, siteId, JSON.stringify(payload)],
  );
  return rows[0]!.id;
};

const row = async (id: string) =>
  (
    await pool.query<{
      attempts: number;
      processed_at: Date | null;
      failed_at: Date | null;
      last_error: string | null;
      delay: number;
    }>(
      `select attempts, processed_at, failed_at, last_error,
              extract(epoch from next_attempt_at - now())::float as delay
         from ops.outbox where id = $1`,
      [id],
    )
  ).rows[0]!;

const recorder = () => {
  const calls: string[][] = [];
  const revalidator: Revalidator = {
    revalidate: vi.fn(async ({ tags }) => {
      calls.push(tags);
    }),
  };
  return { calls, revalidator };
};

describe('OutboxService', () => {
  it('delivers a batch as one revalidate call with the merged tags', async () => {
    const { calls, revalidator } = recorder();
    const a = await insert('page.published', 1, { collection: 'pages', docId: 5, path: '/a' });
    await insert('nav.changed', 1);
    await insert('page.deleted', 2, { path: '/b' });

    const service = new OutboxService(pool, revalidator);
    expect(await service.processBatch()).toEqual({ claimed: 3, delivered: 3, failed: 0 });
    expect(calls).toEqual([['nav:1', 'site:1', 'site:2']]);
    expect(await row(a)).toMatchObject({ attempts: 1, last_error: null });
    expect((await row(a)).processed_at).toBeInstanceOf(Date);

    // Nothing left to do.
    expect(await service.processBatch()).toEqual({ claimed: 0, delivered: 0, failed: 0 });
    expect(await service.stats()).toEqual({ pending: 0, failed: 0, oldestPendingSeconds: null });
  });

  it('backs off after a failed delivery and retries once due', async () => {
    const revalidator: Revalidator = {
      revalidate: vi.fn().mockRejectedValueOnce(new Error('web is down')),
    };
    const id = await insert('site.changed', 1);
    const service = new OutboxService(pool, revalidator);

    expect(await service.processBatch()).toEqual({ claimed: 1, delivered: 0, failed: 1 });
    const failed = await row(id);
    expect(failed).toMatchObject({ attempts: 1, processed_at: null, last_error: 'web is down' });
    expect(failed.delay).toBeGreaterThan(1); // 2^1 seconds
    expect(failed.delay).toBeLessThanOrEqual(2);

    // Not due yet.
    expect(await service.processBatch()).toMatchObject({ claimed: 0 });
    expect((await service.stats()).pending).toBe(1);

    await pool.query('update ops.outbox set next_attempt_at = now()');
    expect(await service.processBatch()).toEqual({ claimed: 1, delivered: 1, failed: 0 });
    expect(await row(id)).toMatchObject({ attempts: 2, last_error: null });
  });

  it(`marks a row failed after ${MAX_ATTEMPTS} attempts, and retryFailed requeues it`, async () => {
    const revalidator: Revalidator = { revalidate: vi.fn().mockRejectedValue(new Error('nope')) };
    const id = await insert('redirects.changed', 3);
    await pool.query('update ops.outbox set attempts = $1', [MAX_ATTEMPTS - 1]);
    const service = new OutboxService(pool, revalidator);

    expect(await service.processBatch()).toMatchObject({ failed: 1 });
    expect((await row(id)).failed_at).toBeInstanceOf(Date);
    expect(await service.stats()).toMatchObject({ pending: 0, failed: 1 });

    await pool.query('update ops.outbox set next_attempt_at = now()');
    expect(await service.processBatch()).toMatchObject({ claimed: 0 });

    expect(await service.retryFailed()).toBe(1);
    expect(await row(id)).toMatchObject({ attempts: 0, failed_at: null });
    expect(await service.stats()).toMatchObject({ pending: 1, failed: 0 });
  });

  it('never delivers a row twice when workers run concurrently (SKIP LOCKED)', async () => {
    for (let i = 0; i < 40; i++) await insert('page.published', i);
    const delivered: string[] = [];
    const slow: Revalidator = {
      revalidate: async ({ tags }) => {
        await new Promise((resolve) => setTimeout(resolve, 50));
        delivered.push(...tags);
      },
    };
    const workers = [1, 2, 3, 4].map(() => new OutboxService(pool, slow));

    const results = await Promise.all(workers.map((worker) => worker.processBatch(10)));
    expect(results.reduce((sum, r) => sum + r.delivered, 0)).toBe(40);
    expect(delivered).toHaveLength(40);
    expect(new Set(delivered).size).toBe(40);
  });

  it('prunes delivered rows older than the retention window', async () => {
    const { revalidator } = recorder();
    const old = await insert('nav.changed', 1);
    const recent = await insert('nav.changed', 2);
    const pending = await insert('nav.changed', 3);
    await pool.query(
      `update ops.outbox set processed_at = now() - interval '15 days' where id = $1`,
      [old],
    );
    await pool.query(`update ops.outbox set processed_at = now() where id = $1`, [recent]);

    const service = new OutboxService(pool, revalidator);
    expect(await service.prune(14)).toBe(1);
    const { rows } = await pool.query<{ id: string }>('select id from ops.outbox order by id');
    expect(rows.map((r) => r.id)).toEqual([recent, pending]);
  });
});
