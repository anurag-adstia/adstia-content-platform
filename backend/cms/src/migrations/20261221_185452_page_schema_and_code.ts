import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/**
 * Pages get their own structured data and head code (pages → SEO → Structured data & code).
 * Carrier review page types still on their starter setting (no structured data) now give their
 * pages an Article, as new sites' starter types do; a type set to anything else is left alone.
 */
export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "payload"."pages" ADD COLUMN "extra_schema" varchar;
  ALTER TABLE "payload"."pages" ADD COLUMN "head_code" varchar;
  ALTER TABLE "payload"."_pages_v" ADD COLUMN "version_extra_schema" varchar;
  ALTER TABLE "payload"."_pages_v" ADD COLUMN "version_head_code" varchar;`)
  await db.execute(sql`
   UPDATE "payload"."page_types" SET "defaults_structured_data" = 'article'
   WHERE "key" = 'carrier' AND "defaults_structured_data" = 'none';`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   UPDATE "payload"."page_types" SET "defaults_structured_data" = 'none'
   WHERE "key" = 'carrier' AND "defaults_structured_data" = 'article';`)
  await db.execute(sql`
   ALTER TABLE "payload"."pages" DROP COLUMN "extra_schema";
  ALTER TABLE "payload"."pages" DROP COLUMN "head_code";
  ALTER TABLE "payload"."_pages_v" DROP COLUMN "version_extra_schema";
  ALTER TABLE "payload"."_pages_v" DROP COLUMN "version_head_code";`)
}
