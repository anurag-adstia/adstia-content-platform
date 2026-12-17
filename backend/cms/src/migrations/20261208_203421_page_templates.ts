import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres';

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "payload"."pages" ADD COLUMN "is_template" boolean DEFAULT false;
  ALTER TABLE "payload"."_pages_v" ADD COLUMN "version_is_template" boolean DEFAULT false;
  CREATE INDEX "pages_is_template_idx" ON "payload"."pages" USING btree ("is_template");
  CREATE INDEX "_pages_v_version_version_is_template_idx" ON "payload"."_pages_v" USING btree ("version_is_template");`);
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP INDEX "payload"."pages_is_template_idx";
  DROP INDEX "payload"."_pages_v_version_version_is_template_idx";
  ALTER TABLE "payload"."pages" DROP COLUMN "is_template";
  ALTER TABLE "payload"."_pages_v" DROP COLUMN "version_is_template";`);
}
