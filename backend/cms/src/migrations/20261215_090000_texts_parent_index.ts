import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres';

/**
 * Indexes the parent link of Payload's `*_texts` tables (the values of hasMany text fields).
 * Payload indexes the parent of every other child table but not these, and every save deletes
 * from them by parent (pages: on each autosave, in `_pages_v_texts`), as every read joins them.
 * Without the index that is a full scan, which grows with every saved version.
 */
const TABLES = ['pages_texts', '_pages_v_texts', 'site_settings_texts', '_site_settings_v_texts'];

export async function up({ db }: MigrateUpArgs): Promise<void> {
  for (const table of TABLES) {
    await db.execute(
      sql.raw(
        `CREATE INDEX IF NOT EXISTS "${table}_parent_idx" ON "payload"."${table}" USING btree ("parent_id");`,
      ),
    );
  }
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  for (const table of TABLES) {
    await db.execute(sql.raw(`DROP INDEX IF EXISTS "payload"."${table}_parent_idx";`));
  }
}
