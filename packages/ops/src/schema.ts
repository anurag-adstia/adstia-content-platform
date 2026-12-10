import { sql } from 'drizzle-orm';
import { bigserial, index, integer, jsonb, pgSchema, text, timestamp } from 'drizzle-orm/pg-core';

/** Postgres schema for the outbox (design §5.3). Payload's tables live in schema "payload"; the CMS
 * writes outbox rows in content transactions and its background loop delivers them. */
export const ops = pgSchema('ops');

/**
 * Transactional outbox (design D7, §8.1). Payload hooks insert a row in the same transaction
 * as the content change; the worker delivers it (cache revalidation) and marks it processed.
 */
export const outbox = ops.table(
  'outbox',
  {
    id: bigserial('id', { mode: 'number' }).primaryKey(),
    type: text('type').notNull(),
    siteId: integer('site_id'),
    payload: jsonb('payload').notNull().default({}),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    attempts: integer('attempts').notNull().default(0),
    nextAttemptAt: timestamp('next_attempt_at', { withTimezone: true }).notNull().defaultNow(),
    processedAt: timestamp('processed_at', { withTimezone: true }),
    failedAt: timestamp('failed_at', { withTimezone: true }),
    lastError: text('last_error'),
  },
  (table) => [
    index('outbox_pending_idx')
      .on(table.nextAttemptAt)
      .where(sql`${table.processedAt} is null and ${table.failedAt} is null`),
  ],
);

export type OutboxRow = typeof outbox.$inferSelect;
