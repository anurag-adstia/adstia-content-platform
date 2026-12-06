import { Pool } from 'pg';
import { loadEnv } from '../config/env';
import { OutboxService } from '../outbox/outbox.service';

/** Puts failed outbox rows back in the queue (pnpm --filter @adstia/api outbox:retry). */
async function main() {
  const pool = new Pool({ connectionString: loadEnv().DATABASE_URL });
  try {
    const service = new OutboxService(pool, { revalidate: async () => undefined });
    console.log(`requeued ${await service.retryFailed()} failed outbox row(s)`);
    console.log(await service.stats());
  } finally {
    await pool.end();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
