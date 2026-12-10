import config from '@payload-config';
import { getPayload } from 'payload';
import type { Pool } from 'pg';

import { migrateOpsLocked } from './run';

/**
 * Applies pending "ops" (outbox) migrations: pnpm --filter @adstia/cms migrate:ops. The server
 * also applies them at startup (start.ts); this is for deploy pipelines and the root `migrate`.
 */
const payload = await getPayload({ config });
await migrateOpsLocked((payload.db as unknown as { pool: Pool }).pool);
console.log('ops migrations applied');
process.exit(0);
