import config from '@payload-config';
import { getPayload } from 'payload';
import type { Pool } from 'pg';

import { OutboxService } from './outbox';

/** Puts failed outbox rows back in the queue: pnpm --filter @adstia/cms outbox:retry */
const payload = await getPayload({ config });
const service = new OutboxService((payload.db as unknown as { pool: Pool }).pool, {
  revalidate: async () => undefined,
});
console.log(`requeued ${await service.retryFailed()} failed outbox row(s)`);
console.log(await service.stats());
process.exit(0);
