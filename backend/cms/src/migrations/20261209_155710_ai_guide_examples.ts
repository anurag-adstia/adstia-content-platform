import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "payload"."ai_guides_rels" ADD COLUMN "pages_id" integer;
  ALTER TABLE "payload"."ai_guides_rels" ADD CONSTRAINT "ai_guides_rels_pages_fk" FOREIGN KEY ("pages_id") REFERENCES "payload"."pages"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "ai_guides_rels_pages_id_idx" ON "payload"."ai_guides_rels" USING btree ("pages_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "payload"."ai_guides_rels" DROP CONSTRAINT "ai_guides_rels_pages_fk";
  
  DROP INDEX "payload"."ai_guides_rels_pages_id_idx";
  ALTER TABLE "payload"."ai_guides_rels" DROP COLUMN "pages_id";`)
}
