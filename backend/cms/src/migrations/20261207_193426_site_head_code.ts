import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres';

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "payload"."enum_head_meta_attribute" AS ENUM('name', 'property', 'http-equiv');
  CREATE TYPE "payload"."enum__head_meta_v_attribute" AS ENUM('name', 'property', 'http-equiv');
  CREATE TABLE "payload"."head_meta" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"attribute" "payload"."enum_head_meta_attribute" DEFAULT 'name',
  	"key" varchar,
  	"content" varchar
  );
  
  CREATE TABLE "payload"."_head_meta_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"attribute" "payload"."enum__head_meta_v_attribute" DEFAULT 'name',
  	"key" varchar,
  	"content" varchar,
  	"_uuid" varchar
  );
  
  ALTER TABLE "payload"."site_settings" ADD COLUMN "head_custom_code" varchar;
  ALTER TABLE "payload"."_site_settings_v" ADD COLUMN "version_head_custom_code" varchar;
  ALTER TABLE "payload"."head_meta" ADD CONSTRAINT "head_meta_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."site_settings"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."_head_meta_v" ADD CONSTRAINT "_head_meta_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."_site_settings_v"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "head_meta_order_idx" ON "payload"."head_meta" USING btree ("_order");
  CREATE INDEX "head_meta_parent_id_idx" ON "payload"."head_meta" USING btree ("_parent_id");
  CREATE INDEX "_head_meta_v_order_idx" ON "payload"."_head_meta_v" USING btree ("_order");
  CREATE INDEX "_head_meta_v_parent_id_idx" ON "payload"."_head_meta_v" USING btree ("_parent_id");`);
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "payload"."head_meta" CASCADE;
  DROP TABLE "payload"."_head_meta_v" CASCADE;
  ALTER TABLE "payload"."site_settings" DROP COLUMN "head_custom_code";
  ALTER TABLE "payload"."_site_settings_v" DROP COLUMN "version_head_custom_code";
  DROP TYPE "payload"."enum_head_meta_attribute";
  DROP TYPE "payload"."enum__head_meta_v_attribute";`);
}
