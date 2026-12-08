import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres';

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "payload"."enum_saved_sections_kind" AS ENUM('block', 'row');
  CREATE TABLE "payload"."saved_sections" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"site_id" integer,
  	"name" varchar NOT NULL,
  	"kind" "payload"."enum_saved_sections_kind" NOT NULL,
  	"block_type" varchar,
  	"list_shape" varchar,
  	"list_label" varchar,
  	"summary" varchar,
  	"data" jsonb NOT NULL,
  	"saved_by_id" integer,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "payload"."payload_locked_documents_rels" ADD COLUMN "saved_sections_id" integer;
  ALTER TABLE "payload"."saved_sections" ADD CONSTRAINT "saved_sections_site_id_sites_id_fk" FOREIGN KEY ("site_id") REFERENCES "payload"."sites"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."saved_sections" ADD CONSTRAINT "saved_sections_saved_by_id_users_id_fk" FOREIGN KEY ("saved_by_id") REFERENCES "payload"."users"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "saved_sections_site_idx" ON "payload"."saved_sections" USING btree ("site_id");
  CREATE INDEX "saved_sections_saved_by_idx" ON "payload"."saved_sections" USING btree ("saved_by_id");
  CREATE INDEX "saved_sections_updated_at_idx" ON "payload"."saved_sections" USING btree ("updated_at");
  CREATE INDEX "saved_sections_created_at_idx" ON "payload"."saved_sections" USING btree ("created_at");
  ALTER TABLE "payload"."payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_saved_sections_fk" FOREIGN KEY ("saved_sections_id") REFERENCES "payload"."saved_sections"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_saved_sections_id_idx" ON "payload"."payload_locked_documents_rels" USING btree ("saved_sections_id");`);
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "payload"."saved_sections" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "payload"."saved_sections" CASCADE;
  ALTER TABLE "payload"."payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_saved_sections_fk";
  
  DROP INDEX "payload"."payload_locked_documents_rels_saved_sections_id_idx";
  ALTER TABLE "payload"."payload_locked_documents_rels" DROP COLUMN "saved_sections_id";
  DROP TYPE "payload"."enum_saved_sections_kind";`);
}
