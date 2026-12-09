import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres';

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "payload"."site_settings" ADD COLUMN "seo_robots_txt" varchar;
  ALTER TABLE "payload"."_site_settings_v" ADD COLUMN "version_seo_robots_txt" varchar;`);
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "payload"."site_settings" DROP COLUMN "seo_robots_txt";
  ALTER TABLE "payload"."_site_settings_v" DROP COLUMN "version_seo_robots_txt";`);
}
