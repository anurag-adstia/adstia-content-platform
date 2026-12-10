/**
 * The `ops` schema (the outbox). backend inserts outbox rows inside its content
 * transactions and delivers them from its background loop (backend/src/background). Database access is in `@adstia/ops/db`.
 */
export {
  OUTBOX_EVENT_TYPES,
  tagsForEvent,
  tagsForEvents,
  type OutboxEvent,
  type OutboxEventType,
} from './events.js';

/** Fully qualified table name, for raw SQL inserts from Payload hooks. */
export const OUTBOX_TABLE = '"ops"."outbox"';
