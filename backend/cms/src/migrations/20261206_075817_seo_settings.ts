import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres';

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "payload"."site_settings_texts" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"text" varchar
  );
  
  CREATE TABLE "payload"."_site_settings_v_texts" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"text" varchar
  );
  
  ALTER TABLE "payload"."site_settings" ADD COLUMN "seo_twitter_handle" varchar;
  ALTER TABLE "payload"."site_settings" ADD COLUMN "seo_google_site_verification" varchar;
  ALTER TABLE "payload"."_site_settings_v" ADD COLUMN "version_seo_twitter_handle" varchar;
  ALTER TABLE "payload"."_site_settings_v" ADD COLUMN "version_seo_google_site_verification" varchar;
  ALTER TABLE "payload"."site_settings_texts" ADD CONSTRAINT "site_settings_texts_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "payload"."site_settings"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."_site_settings_v_texts" ADD CONSTRAINT "_site_settings_v_texts_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "payload"."_site_settings_v"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "site_settings_texts_order_parent" ON "payload"."site_settings_texts" USING btree ("order","parent_id");
  CREATE INDEX "_site_settings_v_texts_order_parent" ON "payload"."_site_settings_v_texts" USING btree ("order","parent_id");`);
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "payload"."site_settings_texts" CASCADE;
  DROP TABLE "payload"."_site_settings_v_texts" CASCADE;
  ALTER TABLE "payload"."site_settings" DROP COLUMN "seo_twitter_handle";
  ALTER TABLE "payload"."site_settings" DROP COLUMN "seo_google_site_verification";
  ALTER TABLE "payload"."_site_settings_v" DROP COLUMN "version_seo_twitter_handle";
  ALTER TABLE "payload"."_site_settings_v" DROP COLUMN "version_seo_google_site_verification";`);
}
