import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres';

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "payload"."enum_activity_action" AS ENUM('created', 'updated', 'published', 'unpublished', 'moved', 'deleted');
  CREATE TYPE "payload"."enum_activity_doc_collection" AS ENUM('pages', 'authors', 'folders');
  CREATE TABLE "payload"."activity" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"site_id" integer,
  	"user_id" integer,
  	"user_name" varchar,
  	"action" "payload"."enum_activity_action" NOT NULL,
  	"doc_collection" "payload"."enum_activity_doc_collection" NOT NULL,
  	"doc_id" numeric NOT NULL,
  	"doc_name" varchar,
  	"doc_path" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "payload"."payload_locked_documents_rels" ADD COLUMN "activity_id" integer;
  ALTER TABLE "payload"."activity" ADD CONSTRAINT "activity_site_id_sites_id_fk" FOREIGN KEY ("site_id") REFERENCES "payload"."sites"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."activity" ADD CONSTRAINT "activity_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "payload"."users"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "activity_site_idx" ON "payload"."activity" USING btree ("site_id");
  CREATE INDEX "activity_user_idx" ON "payload"."activity" USING btree ("user_id");
  CREATE INDEX "activity_updated_at_idx" ON "payload"."activity" USING btree ("updated_at");
  CREATE INDEX "activity_created_at_idx" ON "payload"."activity" USING btree ("created_at");
  CREATE INDEX "site_updatedAt_idx" ON "payload"."activity" USING btree ("site_id","updated_at");
  CREATE INDEX "user_updatedAt_idx" ON "payload"."activity" USING btree ("user_id","updated_at");
  CREATE INDEX "docCollection_docId_updatedAt_idx" ON "payload"."activity" USING btree ("doc_collection","doc_id","updated_at");
  ALTER TABLE "payload"."payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_activity_fk" FOREIGN KEY ("activity_id") REFERENCES "payload"."activity"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_activity_id_idx" ON "payload"."payload_locked_documents_rels" USING btree ("activity_id");`);
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "payload"."activity" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "payload"."activity" CASCADE;
  ALTER TABLE "payload"."payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_activity_fk";
  
  DROP INDEX "payload"."payload_locked_documents_rels_activity_id_idx";
  ALTER TABLE "payload"."payload_locked_documents_rels" DROP COLUMN "activity_id";
  DROP TYPE "payload"."enum_activity_action";
  DROP TYPE "payload"."enum_activity_doc_collection";`);
}
