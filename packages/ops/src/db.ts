import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import type { Pool } from 'pg';

import * as schema from './schema.js';

export { outbox, ops, type OutboxRow } from './schema.js';
export { schema };

export type OpsDatabase = NodePgDatabase<typeof schema>;

/** Drizzle over an existing pool (the app owns the pool's lifecycle). */
export const createOpsDb = (pool: Pool): OpsDatabase => drizzle(pool, { schema });

/**
 * Folder of the committed SQL migrations (generated with `pnpm db:generate`), found next to this
 * file. Bundlers move this file, so a bundled app (backend/cms) passes the folder to migrateOps.
 */
export const OPS_MIGRATIONS_FOLDER = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
  'migrations',
);

/** Applies pending `ops` migrations. Its bookkeeping table lives in schema `ops` too. */
export async function migrateOps(
  pool: Pool,
  migrationsFolder: string = OPS_MIGRATIONS_FOLDER,
): Promise<void> {
  await pool.query('create schema if not exists "ops"');
  await migrate(createOpsDb(pool), {
    migrationsFolder,
    migrationsSchema: 'ops',
    migrationsTable: '__drizzle_migrations',
  });
}
