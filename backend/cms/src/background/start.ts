import config from '@payload-config';
import { createRevalidateClient } from '@adstia/sdk';
import { getPayload } from 'payload';
import type { Pool } from 'pg';

import { env } from '../env';
import { migrateOpsLocked, runBackground } from './run';

const STARTED = Symbol.for('adstia.cms.background');

/**
 * Starts the background work once per server process (called from src/instrumentation.ts).
 * Never throws: a failure is logged and retried, so the admin still serves.
 */
export async function startBackground(): Promise<void> {
  const global = globalThis as { [STARTED]?: boolean };
  if (global[STARTED] || !env.BACKGROUND_JOBS) return;
  global[STARTED] = true;

  // Runs for the life of the process. No signal handlers: Next exits on SIGTERM, and an
  // interrupted outbox batch rolls back with its transaction, so nothing is lost.
  const abort = new AbortController();

  void (async () => {
    // Retry until the database is reachable (e.g. the server starts before Postgres).
    for (let attempt = 1; !abort.signal.aborted; attempt++) {
      try {
        const payload = await getPayload({ config });
        const pool = (payload.db as unknown as { pool: Pool }).pool;
        await migrateOpsLocked(pool);
        payload.logger.info('background: outbox delivery and scheduled publish started');
        await runBackground({
          pool,
          revalidator: env.REVALIDATE_SECRET
            ? createRevalidateClient({ url: env.WEB_REVALIDATE_URL, secret: env.REVALIDATE_SECRET })
            : undefined,
          runJobs: async () =>
            await payload.jobs.run({
              allQueues: true,
              limit: 100,
              overrideAccess: true,
              // Quiet about each run, but a failing job (a scheduled publish refused) is logged.
              silent: { info: true, error: false },
            }),
          logger: {
            info: (msg) => payload.logger.info(msg),
            warn: (msg) => payload.logger.warn(msg),
            error: ({ err, msg }) => payload.logger.error({ err, msg }),
          },
          pollMs: env.OUTBOX_POLL_MS,
          signal: abort.signal,
        });
        return;
      } catch (error) {
        console.error(`background: start failed (attempt ${attempt}); retrying in 10 s`, error);
        await new Promise((resolve) => setTimeout(resolve, 10_000));
      }
    }
  })();
}
