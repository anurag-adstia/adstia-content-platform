import { migrateOps } from '@adstia/ops/db';
import { Pool } from 'pg';

export const DEFAULT_API_TEST_DATABASE_URL =
  'postgres://adstia:adstia@127.0.0.1:5434/adstia_api_test';

/**
 * Integration tests use their own database (API_TEST_DATABASE_URL, default adstia_api_test),
 * separate from the CMS test database so the two suites can run in parallel. It is created if
 * missing and its "ops" schema is rebuilt from the committed migrations.
 */
export default async function setup() {
  const url = new URL(process.env.API_TEST_DATABASE_URL ?? DEFAULT_API_TEST_DATABASE_URL);
  const database = url.pathname.slice(1);
  if (!/^[a-z0-9_]+$/.test(database) || !database.includes('test')) {
    throw new Error(`Refusing to reset "${database}": the test database name must contain "test".`);
  }

  const adminUrl = new URL(url);
  adminUrl.pathname = '/postgres';
  const admin = new Pool({ connectionString: adminUrl.toString(), max: 1 });
  const exists = await admin.query('select 1 from pg_database where datname = $1', [database]);
  if (!exists.rowCount) await admin.query(`create database "${database}"`);
  await admin.end();

  const pool = new Pool({ connectionString: url.toString(), max: 1 });
  await pool.query('drop schema if exists "ops" cascade');
  await migrateOps(pool);
  await pool.end();
}
