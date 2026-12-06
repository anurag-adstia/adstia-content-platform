/**
 * The `ops` schema shared by backend/api (owner: migrations, worker) and backend/cms (which
 * inserts outbox rows inside its own transactions). Database access is in `@adstia/ops/db`.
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
