import { migrateOps } from '@adstia/ops/db';
import pg from 'pg';

/**
 * Integration tests run against their own database (TEST_DATABASE_URL, default
 * adstia_platform_test on the docker-compose Postgres). It is created if missing and its
 * "payload" and "ops" schemas are dropped, so every run starts from the committed migrations.
 * The "ops" schema (the outbox) is migrated here because Payload hooks write outbox rows into it
 * and src/background delivers them.
 */
export default async function setup() {
  const url = new URL(
    process.env.TEST_DATABASE_URL ?? 'postgres://adstia:adstia@127.0.0.1:5434/adstia_platform_test',
  );
  const database = url.pathname.slice(1);
  if (!/^[a-z0-9_]+$/.test(database) || !database.includes('test')) {
    throw new Error(`Refusing to reset "${database}": the test database name must contain "test".`);
  }

  const adminUrl = new URL(url);
  adminUrl.pathname = '/postgres';
  const admin = new pg.Client({ connectionString: adminUrl.toString() });
  await admin.connect();
  const exists = await admin.query('select 1 from pg_database where datname = $1', [database]);
  if (!exists.rowCount) await admin.query(`create database "${database}"`);
  await admin.end();

  const client = new pg.Client({ connectionString: url.toString() });
  await client.connect();
  await client.query('drop schema if exists "payload" cascade');
  await client.query('drop schema if exists "ops" cascade');
  await client.end();

  const pool = new pg.Pool({ connectionString: url.toString() });
  await migrateOps(pool);
  await pool.end();
}
