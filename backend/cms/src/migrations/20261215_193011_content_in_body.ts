import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres';

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TYPE "payload"."enum_page_types_allowed_blocks" ADD VALUE 'contentSection';
  ALTER TYPE "payload"."enum_page_types_allowed_blocks" ADD VALUE 'carrierCardWrapper';
  ALTER TYPE "payload"."enum_page_types_allowed_blocks" ADD VALUE 'sources';`);
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  // Rows naming the new sections would not fit the old type: they go first.
  await db.execute(sql`
   DELETE FROM "payload"."page_types_allowed_blocks" WHERE "value" IN ('contentSection', 'carrierCardWrapper', 'sources');
   ALTER TABLE "payload"."page_types_allowed_blocks" ALTER COLUMN "value" SET DATA TYPE text;
  DROP TYPE "payload"."enum_page_types_allowed_blocks";
  CREATE TYPE "payload"."enum_page_types_allowed_blocks" AS ENUM('hero', 'articleBody', 'articleHub', 'articleArchive', 'legalText', 'columnSection', 'homeHeroSection', 'logoCarousel', 'pageSection');
  ALTER TABLE "payload"."page_types_allowed_blocks" ALTER COLUMN "value" SET DATA TYPE "payload"."enum_page_types_allowed_blocks" USING "value"::"payload"."enum_page_types_allowed_blocks";`);
}
