import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "payload"."pages_b_archive" ADD COLUMN "only_under" boolean DEFAULT false;
  ALTER TABLE "payload"."__pages_v_b_archive_v" ADD COLUMN "only_under" boolean DEFAULT false;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "payload"."pages_b_archive" DROP COLUMN "only_under";
  ALTER TABLE "payload"."__pages_v_b_archive_v" DROP COLUMN "only_under";`)
}
