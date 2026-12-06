import { migrateOps } from '@adstia/ops/db';
import { Pool } from 'pg';
import { loadEnv } from '../config/env';

/** Applies the "ops" schema migrations (pnpm --filter @adstia/api db:migrate). */
async function main() {
  const pool = new Pool({ connectionString: loadEnv().DATABASE_URL });
  try {
    await migrateOps(pool);
    console.log('ops schema is up to date');
  } finally {
    await pool.end();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
