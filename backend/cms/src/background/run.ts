import { migrateOps } from '@adstia/ops/db';
import path from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import type { Pool } from 'pg';

import { OutboxService, type Revalidator } from './outbox';

/**
 * The CMS's background work (was the backend/api worker). Every CMS instance runs it; Postgres
 * keeps instances from doing the same work twice:
 *
 * - outbox delivery (design §8.1): batches back to back while there is work, then one poll
 *   every `pollMs`. Rows are claimed with FOR UPDATE SKIP LOCKED (outbox.ts).
 * - scheduled publish (§8.2): every minute, Payload runs due jobs. Only the instance holding an
 *   advisory lock runs them, because Payload's own job claim is not safe across instances.
 * - housekeeping: hourly, delivered rows older than 14 days are deleted.
 */

export interface Logger {
  info(message: string): void;
  warn(message: string): void;
  error(details: { err: unknown; msg: string }): void;
}

export interface BackgroundOptions {
  pool: Pool;
  /** Unset: outbox rows stay pending (REVALIDATE_SECRET missing). */
  revalidator?: Revalidator;
  /** Runs due Payload jobs (scheduled publish). */
  runJobs: () => Promise<{ remainingJobsFromQueried?: number } | void>;
  logger: Logger;
  pollMs: number;
  signal: AbortSignal;
  jobsEveryMs?: number;
  pruneEveryMs?: number;
  statsEveryMs?: number;
}

/** pg advisory lock keys, fixed for this app (any two distinct bigints). */
export const LOCKS = { migrateOps: 7_201_001, scheduledJobs: 7_201_002 } as const;

const DAY_RETENTION = 14;

/**
 * packages/ops/migrations, from the CMS folder: the working folder in dev, in `payload run`
 * scripts, and in the standalone build (whose server.js runs from its backend/cms copy, with the
 * folder traced in by next.config.ts). Next bundles @adstia/ops, so it cannot find it itself.
 */
export const OPS_MIGRATIONS = path.resolve(process.cwd(), '../../packages/ops/migrations');

/** Applies pending "ops" migrations, one instance at a time. */
export async function migrateOpsLocked(pool: Pool): Promise<void> {
  const client = await pool.connect();
  try {
    await client.query('select pg_advisory_lock($1)', [LOCKS.migrateOps]);
    try {
      await migrateOps(pool, OPS_MIGRATIONS);
    } finally {
      await client.query('select pg_advisory_unlock($1)', [LOCKS.migrateOps]);
    }
  } finally {
    client.release();
  }
}

/** Runs `work` only if no other instance holds `key`. Returns whether it ran. */
export async function withTryLock(
  pool: Pool,
  key: number,
  work: () => Promise<void>,
): Promise<boolean> {
  const client = await pool.connect();
  try {
    const { rows } = await client.query<{ locked: boolean }>(
      'select pg_try_advisory_lock($1) as locked',
      [key],
    );
    if (!rows[0]?.locked) return false;
    try {
      await work();
    } finally {
      await client.query('select pg_advisory_unlock($1)', [key]);
    }
    return true;
  } finally {
    client.release();
  }
}

const pause = (ms: number, signal: AbortSignal) =>
  sleep(ms, undefined, { signal }).catch(() => undefined);

async function outboxLoop(options: BackgroundOptions, outbox: OutboxService) {
  const { logger, signal } = options;
  const statsEveryMs = options.statsEveryMs ?? 60_000;
  let lastStats = 0;
  while (!signal.aborted) {
    let idle = true;
    try {
      const result = await outbox.processBatch();
      idle = result.claimed === 0;
      if (result.delivered) logger.info(`outbox: revalidated ${result.delivered} event(s)`);
      if (result.failed)
        logger.warn(`outbox: revalidate failed for ${result.failed} event(s); will retry`);
      if (Date.now() - lastStats > statsEveryMs) {
        lastStats = Date.now();
        const stats = await outbox.stats();
        if (stats.failed) {
          logger.error({
            err: null,
            msg: `outbox: ${stats.failed} event(s) failed for good; run "pnpm --filter @adstia/cms outbox:retry"`,
          });
        }
        if (stats.pending > 0 && (stats.oldestPendingSeconds ?? 0) > 60) {
          logger.warn(
            `outbox: ${stats.pending} event(s) pending, oldest ${Math.round(stats.oldestPendingSeconds ?? 0)} s`,
          );
        }
      }
    } catch (error) {
      logger.error({ err: error, msg: 'outbox: batch failed' });
    }
    if (idle) await pause(options.pollMs, options.signal);
  }
}

async function every(
  ms: number,
  signal: AbortSignal,
  logger: Logger,
  name: string,
  work: () => Promise<void>,
) {
  while (!signal.aborted) {
    await pause(ms, signal);
    if (signal.aborted) return;
    try {
      await work();
    } catch (error) {
      logger.error({ err: error, msg: `${name} failed` });
    }
  }
}

/** Starts every loop; resolves when `signal` aborts and the loops have stopped. */
export async function runBackground(options: BackgroundOptions): Promise<void> {
  const { pool, logger, signal } = options;
  const loops: Promise<void>[] = [];

  if (options.revalidator) {
    const outbox = new OutboxService(pool, options.revalidator);
    loops.push(outboxLoop(options, outbox));
    loops.push(
      every(options.pruneEveryMs ?? 3_600_000, signal, logger, 'outbox prune', async () => {
        const pruned = await outbox.prune(DAY_RETENTION);
        if (pruned) logger.info(`outbox: pruned ${pruned} delivered row(s)`);
      }),
    );
  } else {
    logger.warn(
      'outbox: REVALIDATE_SECRET is not set, so published changes do not reach the site until it is',
    );
  }

  loops.push(
    every(options.jobsEveryMs ?? 60_000, signal, logger, 'scheduled publish', async () => {
      await withTryLock(pool, LOCKS.scheduledJobs, async () => {
        const result = await options.runJobs();
        if (result?.remainingJobsFromQueried) {
          logger.info(`scheduled publish: ${result.remainingJobsFromQueried} job(s) still queued`);
        }
      });
    }),
  );

  await Promise.all(loops);
}
