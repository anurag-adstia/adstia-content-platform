import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "payload"."ai_guides" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"site_id" integer,
  	"name" varchar NOT NULL,
  	"instructions" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload"."ai_guides_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"folders_id" integer
  );
  
  ALTER TABLE "payload"."pages" ADD COLUMN "ai_guide_id" integer;
  ALTER TABLE "payload"."_pages_v" ADD COLUMN "version_ai_guide_id" integer;
  ALTER TABLE "payload"."site_settings" ADD COLUMN "ai_writing_guide" varchar;
  ALTER TABLE "payload"."_site_settings_v" ADD COLUMN "version_ai_writing_guide" varchar;
  ALTER TABLE "payload"."payload_locked_documents_rels" ADD COLUMN "ai_guides_id" integer;
  ALTER TABLE "payload"."ai_guides" ADD CONSTRAINT "ai_guides_site_id_sites_id_fk" FOREIGN KEY ("site_id") REFERENCES "payload"."sites"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."ai_guides_rels" ADD CONSTRAINT "ai_guides_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "payload"."ai_guides"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."ai_guides_rels" ADD CONSTRAINT "ai_guides_rels_folders_fk" FOREIGN KEY ("folders_id") REFERENCES "payload"."folders"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "ai_guides_site_idx" ON "payload"."ai_guides" USING btree ("site_id");
  CREATE INDEX "ai_guides_updated_at_idx" ON "payload"."ai_guides" USING btree ("updated_at");
  CREATE INDEX "ai_guides_created_at_idx" ON "payload"."ai_guides" USING btree ("created_at");
  CREATE INDEX "ai_guides_rels_order_idx" ON "payload"."ai_guides_rels" USING btree ("order");
  CREATE INDEX "ai_guides_rels_parent_idx" ON "payload"."ai_guides_rels" USING btree ("parent_id");
  CREATE INDEX "ai_guides_rels_path_idx" ON "payload"."ai_guides_rels" USING btree ("path");
  CREATE INDEX "ai_guides_rels_folders_id_idx" ON "payload"."ai_guides_rels" USING btree ("folders_id");
  ALTER TABLE "payload"."pages" ADD CONSTRAINT "pages_ai_guide_id_ai_guides_id_fk" FOREIGN KEY ("ai_guide_id") REFERENCES "payload"."ai_guides"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."_pages_v" ADD CONSTRAINT "_pages_v_version_ai_guide_id_ai_guides_id_fk" FOREIGN KEY ("version_ai_guide_id") REFERENCES "payload"."ai_guides"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_ai_guides_fk" FOREIGN KEY ("ai_guides_id") REFERENCES "payload"."ai_guides"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "pages_ai_guide_idx" ON "payload"."pages" USING btree ("ai_guide_id");
  CREATE INDEX "_pages_v_version_version_ai_guide_idx" ON "payload"."_pages_v" USING btree ("version_ai_guide_id");
  CREATE INDEX "payload_locked_documents_rels_ai_guides_id_idx" ON "payload"."payload_locked_documents_rels" USING btree ("ai_guides_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "payload"."ai_guides" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."ai_guides_rels" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "payload"."ai_guides" CASCADE;
  DROP TABLE "payload"."ai_guides_rels" CASCADE;
  ALTER TABLE "payload"."pages" DROP CONSTRAINT "pages_ai_guide_id_ai_guides_id_fk";
  
  ALTER TABLE "payload"."_pages_v" DROP CONSTRAINT "_pages_v_version_ai_guide_id_ai_guides_id_fk";
  
  ALTER TABLE "payload"."payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_ai_guides_fk";
  
  DROP INDEX "payload"."pages_ai_guide_idx";
  DROP INDEX "payload"."_pages_v_version_version_ai_guide_idx";
  DROP INDEX "payload"."payload_locked_documents_rels_ai_guides_id_idx";
  ALTER TABLE "payload"."pages" DROP COLUMN "ai_guide_id";
  ALTER TABLE "payload"."_pages_v" DROP COLUMN "version_ai_guide_id";
  ALTER TABLE "payload"."site_settings" DROP COLUMN "ai_writing_guide";
  ALTER TABLE "payload"."_site_settings_v" DROP COLUMN "version_ai_writing_guide";
  ALTER TABLE "payload"."payload_locked_documents_rels" DROP COLUMN "ai_guides_id";`)
}
