import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// IF NOT EXISTS: dev databases already ran an earlier copy of this migration (20261221_205134).
export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "payload"."authors" ADD COLUMN IF NOT EXISTS "works_for_name" varchar;
  ALTER TABLE "payload"."authors" ADD COLUMN IF NOT EXISTS "works_for_url" varchar;
  ALTER TABLE "payload"."_authors_v" ADD COLUMN IF NOT EXISTS "version_works_for_name" varchar;
  ALTER TABLE "payload"."_authors_v" ADD COLUMN IF NOT EXISTS "version_works_for_url" varchar;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "payload"."authors" DROP COLUMN IF EXISTS "works_for_name";
  ALTER TABLE "payload"."authors" DROP COLUMN IF EXISTS "works_for_url";
  ALTER TABLE "payload"."_authors_v" DROP COLUMN IF EXISTS "version_works_for_name";
  ALTER TABLE "payload"."_authors_v" DROP COLUMN IF EXISTS "version_works_for_url";`)
}
