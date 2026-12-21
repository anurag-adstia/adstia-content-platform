import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "payload"."authors" ADD COLUMN "works_for_name" varchar;
  ALTER TABLE "payload"."authors" ADD COLUMN "works_for_url" varchar;
  ALTER TABLE "payload"."_authors_v" ADD COLUMN "version_works_for_name" varchar;
  ALTER TABLE "payload"."_authors_v" ADD COLUMN "version_works_for_url" varchar;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "payload"."authors" DROP COLUMN "works_for_name";
  ALTER TABLE "payload"."authors" DROP COLUMN "works_for_url";
  ALTER TABLE "payload"."_authors_v" DROP COLUMN "version_works_for_name";
  ALTER TABLE "payload"."_authors_v" DROP COLUMN "version_works_for_url";`)
}
