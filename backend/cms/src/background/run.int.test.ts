import { Pool } from 'pg';
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';

import type { Revalidator } from './outbox';
import { LOCKS, migrateOpsLocked, runBackground, withTryLock, type Logger } from './run';

/** The background loop against the integration test database (test/global-setup.ts). */

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
afterAll(() => pool.end());

beforeEach(async () => {
  await pool.query('truncate ops.outbox restart identity');
});

const logger: Logger = { info: vi.fn(), warn: vi.fn(), error: vi.fn() };

const until = async (check: () => Promise<boolean>, ms = 5000) => {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (await check()) return;
    await new Promise((resolve) => setTimeout(resolve, 25));
  }
  throw new Error('timed out');
};

describe('background loop', () => {
  it('applies ops migrations from several instances at once', async () => {
    await Promise.all([migrateOpsLocked(pool), migrateOpsLocked(pool), migrateOpsLocked(pool)]);
    const { rows } = await pool.query('select count(*)::int as n from ops.outbox');
    expect(rows[0]).toEqual({ n: 0 });
  });

  it('withTryLock runs the work in one instance only', async () => {
    let release!: () => void;
    const held = new Promise<void>((resolve) => (release = resolve));
    const first = withTryLock(pool, LOCKS.scheduledJobs, () => held);
    await new Promise((resolve) => setTimeout(resolve, 50));
    const second = await withTryLock(pool, LOCKS.scheduledJobs, async () => undefined);
    release();
    expect(await first).toBe(true);
    expect(second).toBe(false);
    // Free again once the first finished.
    expect(await withTryLock(pool, LOCKS.scheduledJobs, async () => undefined)).toBe(true);
  });

  it('two instances deliver each event exactly once and run scheduled jobs one at a time', async () => {
    for (let i = 0; i < 30; i++) {
      await pool.query(
        `insert into ops.outbox (type, site_id, payload) values ('site.changed', $1, '{}')`,
        [i],
      );
    }
    const delivered: string[] = [];
    const revalidator: Revalidator = {
      revalidate: async ({ tags }) => {
        await new Promise((resolve) => setTimeout(resolve, 20));
        delivered.push(...tags);
      },
    };
    let running = 0;
    let overlap = false;
    let jobRuns = 0;
    const runJobs = async () => {
      running++;
      if (running > 1) overlap = true;
      jobRuns++;
      await new Promise((resolve) => setTimeout(resolve, 80));
      running--;
    };

    const abort = new AbortController();
    const instance = () =>
      runBackground({
        pool,
        revalidator,
        runJobs,
        logger,
        pollMs: 20,
        jobsEveryMs: 30,
        signal: abort.signal,
      });
    const instances = [instance(), instance()];

    await until(async () => {
      const { rows } = await pool.query(
        'select count(*)::int as n from ops.outbox where processed_at is null',
      );
      return rows[0].n === 0;
    });
    await until(async () => jobRuns >= 3);
    abort.abort();
    await Promise.all(instances);

    // One site:<id> tag per event: every event delivered, none twice.
    const siteTags = delivered.filter((tag) => /^site:\d+$/.test(tag));
    expect(siteTags).toHaveLength(30);
    expect(new Set(siteTags).size).toBe(30);
    expect(overlap).toBe(false);
  });

  it('keeps events pending and retries them while the web is down', async () => {
    await pool.query(
      `insert into ops.outbox (type, site_id, payload) values ('nav.changed', 1, '{}')`,
    );
    let up = false;
    const calls: string[][] = [];
    const revalidator: Revalidator = {
      revalidate: async ({ tags }) => {
        if (!up) throw new Error('fetch failed');
        calls.push(tags);
      },
    };
    const abort = new AbortController();
    const loop = runBackground({
      pool,
      revalidator,
      runJobs: async () => undefined,
      logger,
      pollMs: 20,
      signal: abort.signal,
    });

    await until(async () => {
      const { rows } = await pool.query('select attempts from ops.outbox');
      return rows[0].attempts >= 1;
    });
    expect(calls).toEqual([]);
    up = true;
    // Skip the backoff instead of waiting 2 s.
    await pool.query('update ops.outbox set next_attempt_at = now()');
    await until(async () => calls.length === 1);
    abort.abort();
    await loop;
    const { rows } = await pool.query('select attempts, processed_at from ops.outbox');
    expect(rows[0].attempts).toBe(2);
    expect(rows[0].processed_at).toBeInstanceOf(Date);
  });

  it('without a revalidator, leaves events pending and warns', async () => {
    await pool.query(
      `insert into ops.outbox (type, site_id, payload) values ('nav.changed', 1, '{}')`,
    );
    const warn = vi.fn();
    const abort = new AbortController();
    const loop = runBackground({
      pool,
      runJobs: async () => undefined,
      logger: { ...logger, warn },
      pollMs: 20,
      signal: abort.signal,
    });
    await new Promise((resolve) => setTimeout(resolve, 100));
    abort.abort();
    await loop;
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('REVALIDATE_SECRET'));
    const { rows } = await pool.query('select processed_at from ops.outbox');
    expect(rows[0].processed_at).toBeNull();
  });
});
