import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres';

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "payload"."site_settings" ADD COLUMN "tracking_ahrefs_key" varchar;
  ALTER TABLE "payload"."_site_settings_v" ADD COLUMN "version_tracking_ahrefs_key" varchar;`);
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "payload"."site_settings" DROP COLUMN "tracking_ahrefs_key";
  ALTER TABLE "payload"."_site_settings_v" DROP COLUMN "version_tracking_ahrefs_key";`);
}
