import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "payload"."ai_guides" ADD COLUMN "template_id" integer;
  ALTER TABLE "payload"."ai_guides" ADD CONSTRAINT "ai_guides_template_id_pages_id_fk" FOREIGN KEY ("template_id") REFERENCES "payload"."pages"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "ai_guides_template_idx" ON "payload"."ai_guides" USING btree ("template_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "payload"."ai_guides" DROP CONSTRAINT "ai_guides_template_id_pages_id_fk";
  
  DROP INDEX "payload"."ai_guides_template_idx";
  ALTER TABLE "payload"."ai_guides" DROP COLUMN "template_id";`)
}
