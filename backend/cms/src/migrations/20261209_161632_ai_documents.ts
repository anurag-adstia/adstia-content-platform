import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "payload"."enum_ai_documents_status" AS ENUM('ready', 'no-text', 'failed');
  CREATE TABLE "payload"."ai_documents" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"site_id" integer,
  	"title" varchar,
  	"status" "payload"."enum_ai_documents_status" DEFAULT 'ready',
  	"pages" numeric,
  	"characters" numeric,
  	"preview" varchar,
  	"chunks" jsonb,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"url" varchar,
  	"thumbnail_u_r_l" varchar,
  	"filename" varchar,
  	"mime_type" varchar,
  	"filesize" numeric,
  	"width" numeric,
  	"height" numeric,
  	"focal_x" numeric,
  	"focal_y" numeric
  );
  
  ALTER TABLE "payload"."ai_guides_rels" ADD COLUMN "ai_documents_id" integer;
  ALTER TABLE "payload"."payload_locked_documents_rels" ADD COLUMN "ai_documents_id" integer;
  ALTER TABLE "payload"."ai_documents" ADD CONSTRAINT "ai_documents_site_id_sites_id_fk" FOREIGN KEY ("site_id") REFERENCES "payload"."sites"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "ai_documents_site_idx" ON "payload"."ai_documents" USING btree ("site_id");
  CREATE INDEX "ai_documents_updated_at_idx" ON "payload"."ai_documents" USING btree ("updated_at");
  CREATE INDEX "ai_documents_created_at_idx" ON "payload"."ai_documents" USING btree ("created_at");
  CREATE UNIQUE INDEX "ai_documents_filename_idx" ON "payload"."ai_documents" USING btree ("filename");
  ALTER TABLE "payload"."ai_guides_rels" ADD CONSTRAINT "ai_guides_rels_ai_documents_fk" FOREIGN KEY ("ai_documents_id") REFERENCES "payload"."ai_documents"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_ai_documents_fk" FOREIGN KEY ("ai_documents_id") REFERENCES "payload"."ai_documents"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "ai_guides_rels_ai_documents_id_idx" ON "payload"."ai_guides_rels" USING btree ("ai_documents_id");
  CREATE INDEX "payload_locked_documents_rels_ai_documents_id_idx" ON "payload"."payload_locked_documents_rels" USING btree ("ai_documents_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "payload"."ai_documents" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "payload"."ai_documents" CASCADE;
  ALTER TABLE "payload"."ai_guides_rels" DROP CONSTRAINT "ai_guides_rels_ai_documents_fk";
  
  ALTER TABLE "payload"."payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_ai_documents_fk";
  
  DROP INDEX "payload"."ai_guides_rels_ai_documents_id_idx";
  DROP INDEX "payload"."payload_locked_documents_rels_ai_documents_id_idx";
  ALTER TABLE "payload"."ai_guides_rels" DROP COLUMN "ai_documents_id";
  ALTER TABLE "payload"."payload_locked_documents_rels" DROP COLUMN "ai_documents_id";
  DROP TYPE "payload"."enum_ai_documents_status";`)
}
