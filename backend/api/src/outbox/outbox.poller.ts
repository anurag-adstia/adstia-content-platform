import {
  Inject,
  Injectable,
  Logger,
  type OnApplicationBootstrap,
  type OnApplicationShutdown,
} from '@nestjs/common';
import { setTimeout as sleep } from 'node:timers/promises';
import { ENV } from '../config/config.module';
import type { Env } from '../config/env';
import { OutboxService } from './outbox.service';

/** Report the backlog this often (and warn when rows have failed). */
const STATS_EVERY_MS = 60_000;

/**
 * Drains the outbox continuously: batches back to back while there is work, then one poll every
 * OUTBOX_POLL_MS (1 s by default, so a publish reaches the site within a few seconds).
 */
@Injectable()
export class OutboxPoller implements OnApplicationBootstrap, OnApplicationShutdown {
  private readonly logger = new Logger(OutboxPoller.name);
  private readonly abort = new AbortController();
  private loop?: Promise<void>;

  constructor(
    private readonly outbox: OutboxService,
    @Inject(ENV) private readonly env: Env,
  ) {}

  onApplicationBootstrap() {
    if (!this.env.REVALIDATE_SECRET) {
      this.logger.warn('REVALIDATE_SECRET is not set: outbox events stay pending until it is');
      return;
    }
    this.loop = this.run();
  }

  async onApplicationShutdown() {
    this.abort.abort();
    await this.loop;
  }

  private async run() {
    const signal = this.abort.signal;
    let lastStats = 0;
    while (!signal.aborted) {
      let idle = true;
      try {
        const result = await this.outbox.processBatch();
        idle = result.claimed === 0;
        if (result.delivered) this.logger.log(`revalidated ${result.delivered} outbox event(s)`);
        if (result.failed)
          this.logger.warn(`revalidate failed for ${result.failed} event(s); will retry`);
        if (Date.now() - lastStats > STATS_EVERY_MS) {
          lastStats = Date.now();
          const stats = await this.outbox.stats();
          if (stats.failed) {
            this.logger.error(
              `${stats.failed} outbox event(s) failed for good; run "pnpm --filter @adstia/api outbox:retry"`,
            );
          }
          if (stats.pending) this.logger.log({ msg: 'outbox backlog', ...stats });
        }
      } catch (error) {
        this.logger.error({ err: error, msg: 'outbox batch failed' });
      }
      if (idle) await sleep(this.env.OUTBOX_POLL_MS, undefined, { signal }).catch(() => undefined);
    }
  }
}
