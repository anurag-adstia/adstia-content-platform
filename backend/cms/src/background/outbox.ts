import { tagsForEvents, type OutboxEvent, type OutboxEventType } from '@adstia/ops';
import type { RevalidateRequest } from '@adstia/sdk';
import type { Pool } from 'pg';

/** After this many failed deliveries a row is marked failed and left for a manual retry. */
export const MAX_ATTEMPTS = 10;
/** Retry delay: 2^attempts seconds, at most this many. */
export const MAX_BACKOFF_SECONDS = 600;
/** Rows delivered together; their tags are merged into one revalidate call. */
export const BATCH_SIZE = 100;

export interface Revalidator {
  revalidate(request: RevalidateRequest): Promise<void>;
}

export interface BatchResult {
  claimed: number;
  delivered: number;
  failed: number;
}

type Row = { id: string; type: string; site_id: number | null; payload: Record<string, unknown> };

const toEvent = (row: Row): OutboxEvent => ({
  ...(row.payload as Partial<OutboxEvent>),
  type: row.type as OutboxEventType,
  siteId: row.site_id,
});

/**
 * Delivers the transactional outbox (design §8.1). One batch = one database transaction:
 * claim due rows with FOR UPDATE SKIP LOCKED (so several CMS instances never deliver the same row),
 * send one revalidate call with the merged tags, then mark the rows processed, or schedule a
 * retry with exponential backoff. Rows survive a crash: a restarted server resumes where it left off.
 */
export class OutboxService {
  constructor(
    private readonly pool: Pool,
    private readonly revalidator: Revalidator,
  ) {}

  async processBatch(limit = BATCH_SIZE): Promise<BatchResult> {
    const client = await this.pool.connect();
    try {
      await client.query('begin');
      const { rows } = await client.query<Row>(
        `select id, type, site_id, payload from ops.outbox
          where processed_at is null and failed_at is null and next_attempt_at <= now()
          order by id
          limit $1
          for update skip locked`,
        [limit],
      );
      if (!rows.length) {
        await client.query('commit');
        return { claimed: 0, delivered: 0, failed: 0 };
      }

      const ids = rows.map((row) => row.id);
      const tags = tagsForEvents(rows.map(toEvent));
      try {
        if (tags.length) await this.revalidator.revalidate({ tags });
        await client.query(
          `update ops.outbox set processed_at = now(), attempts = attempts + 1, last_error = null
            where id = any($1::bigint[])`,
          [ids],
        );
        await client.query('commit');
        return { claimed: rows.length, delivered: rows.length, failed: 0 };
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        await client.query(
          `update ops.outbox
              set attempts = attempts + 1,
                  last_error = $2,
                  next_attempt_at = now() + make_interval(secs => least(power(2, attempts + 1), $3)),
                  failed_at = case when attempts + 1 >= $4 then now() end
            where id = any($1::bigint[])`,
          [ids, message.slice(0, 1000), MAX_BACKOFF_SECONDS, MAX_ATTEMPTS],
        );
        await client.query('commit');
        return { claimed: rows.length, delivered: 0, failed: rows.length };
      }
    } catch (error) {
      await client.query('rollback').catch(() => undefined);
      throw error;
    } finally {
      client.release();
    }
  }

  /** Pending and failed counts, and the age of the oldest pending row (outbox lag). */
  async stats(): Promise<{ pending: number; failed: number; oldestPendingSeconds: number | null }> {
    const { rows } = await this.pool.query<{
      pending: string;
      failed: string;
      oldest: number | null;
    }>(
      `select count(*) filter (where processed_at is null and failed_at is null) as pending,
              count(*) filter (where failed_at is not null) as failed,
              extract(epoch from now() - min(created_at) filter (where processed_at is null and failed_at is null))::float as oldest
         from ops.outbox`,
    );
    const row = rows[0];
    return {
      pending: Number(row?.pending ?? 0),
      failed: Number(row?.failed ?? 0),
      oldestPendingSeconds: row?.oldest ?? null,
    };
  }

  /** Puts failed rows back in the queue. Returns how many. */
  async retryFailed(): Promise<number> {
    const result = await this.pool.query(
      `update ops.outbox set failed_at = null, attempts = 0, next_attempt_at = now()
        where failed_at is not null`,
    );
    return result.rowCount ?? 0;
  }

  /** Deletes delivered rows older than the given number of days. */
  async prune(days = 14): Promise<number> {
    const result = await this.pool.query(
      `delete from ops.outbox where processed_at < now() - make_interval(days => $1)`,
      [days],
    );
    return result.rowCount ?? 0;
  }
}
