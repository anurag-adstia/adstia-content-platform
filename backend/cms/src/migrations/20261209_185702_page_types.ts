import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "payload"."enum_pages_structured_data" AS ENUM('article', 'webPage', 'aboutPage', 'collectionPage', 'none');
  CREATE TYPE "payload"."enum__pages_v_version_structured_data" AS ENUM('article', 'webPage', 'aboutPage', 'collectionPage', 'none');
  CREATE TYPE "payload"."enum_page_types_allowed_blocks" AS ENUM('hero', 'articleBody', 'articleHub', 'articleArchive', 'legalText', 'columnSection', 'homeHeroSection', 'logoCarousel', 'pageSection');
  CREATE TYPE "payload"."enum_page_types_defaults_page_style" AS ENUM('home', 'about', 'hub', 'archive', 'article', 'legal');
  CREATE TYPE "payload"."enum_page_types_defaults_schema_type" AS ENUM('Article', 'AboutPage', 'WebPage');
  CREATE TYPE "payload"."enum_page_types_defaults_block_context" AS ENUM('none', 'product', 'carrier');
  CREATE TYPE "payload"."enum_page_types_defaults_structured_data" AS ENUM('article', 'webPage', 'aboutPage', 'collectionPage', 'none');
  CREATE TABLE "payload"."page_types_allowed_blocks" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "payload"."enum_page_types_allowed_blocks",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "payload"."page_types" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"site_id" integer,
  	"name" varchar NOT NULL,
  	"key" varchar NOT NULL,
  	"description" varchar,
  	"article" boolean DEFAULT false,
  	"carrier_review" boolean DEFAULT false,
  	"homepage" boolean DEFAULT false,
  	"defaults_page_style" "payload"."enum_page_types_defaults_page_style",
  	"defaults_schema_type" "payload"."enum_page_types_defaults_schema_type",
  	"defaults_block_context" "payload"."enum_page_types_defaults_block_context",
  	"defaults_structured_data" "payload"."enum_page_types_defaults_structured_data",
  	"starter_page_id" integer,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "payload"."pages" ALTER COLUMN "template" DROP DEFAULT;
  ALTER TABLE "payload"."_pages_v" ALTER COLUMN "version_template" DROP DEFAULT;
  ALTER TABLE "payload"."pages_b_archive" ADD COLUMN "only_type_id" integer;
  ALTER TABLE "payload"."pages" ADD COLUMN "page_type_id" integer;
  ALTER TABLE "payload"."pages" ADD COLUMN "structured_data" "payload"."enum_pages_structured_data";
  ALTER TABLE "payload"."__pages_v_b_archive_v" ADD COLUMN "only_type_id" integer;
  ALTER TABLE "payload"."_pages_v" ADD COLUMN "version_page_type_id" integer;
  ALTER TABLE "payload"."_pages_v" ADD COLUMN "version_structured_data" "payload"."enum__pages_v_version_structured_data";
  ALTER TABLE "payload"."payload_locked_documents_rels" ADD COLUMN "page_types_id" integer;
  ALTER TABLE "payload"."page_types_allowed_blocks" ADD CONSTRAINT "page_types_allowed_blocks_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "payload"."page_types"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."page_types" ADD CONSTRAINT "page_types_site_id_sites_id_fk" FOREIGN KEY ("site_id") REFERENCES "payload"."sites"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."page_types" ADD CONSTRAINT "page_types_starter_page_id_pages_id_fk" FOREIGN KEY ("starter_page_id") REFERENCES "payload"."pages"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "page_types_allowed_blocks_order_idx" ON "payload"."page_types_allowed_blocks" USING btree ("order");
  CREATE INDEX "page_types_allowed_blocks_parent_idx" ON "payload"."page_types_allowed_blocks" USING btree ("parent_id");
  CREATE INDEX "page_types_site_idx" ON "payload"."page_types" USING btree ("site_id");
  CREATE INDEX "page_types_starter_page_idx" ON "payload"."page_types" USING btree ("starter_page_id");
  CREATE INDEX "page_types_updated_at_idx" ON "payload"."page_types" USING btree ("updated_at");
  CREATE INDEX "page_types_created_at_idx" ON "payload"."page_types" USING btree ("created_at");
  CREATE UNIQUE INDEX "site_key_idx" ON "payload"."page_types" USING btree ("site_id","key");
  ALTER TABLE "payload"."pages_b_archive" ADD CONSTRAINT "pages_b_archive_only_type_id_page_types_id_fk" FOREIGN KEY ("only_type_id") REFERENCES "payload"."page_types"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."pages" ADD CONSTRAINT "pages_page_type_id_page_types_id_fk" FOREIGN KEY ("page_type_id") REFERENCES "payload"."page_types"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."__pages_v_b_archive_v" ADD CONSTRAINT "__pages_v_b_archive_v_only_type_id_page_types_id_fk" FOREIGN KEY ("only_type_id") REFERENCES "payload"."page_types"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."_pages_v" ADD CONSTRAINT "_pages_v_version_page_type_id_page_types_id_fk" FOREIGN KEY ("version_page_type_id") REFERENCES "payload"."page_types"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_page_types_fk" FOREIGN KEY ("page_types_id") REFERENCES "payload"."page_types"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "pages_b_archive_only_type_idx" ON "payload"."pages_b_archive" USING btree ("only_type_id");
  CREATE INDEX "pages_page_type_idx" ON "payload"."pages" USING btree ("page_type_id");
  CREATE INDEX "__pages_v_b_archive_v_only_type_idx" ON "payload"."__pages_v_b_archive_v" USING btree ("only_type_id");
  CREATE INDEX "_pages_v_version_version_page_type_idx" ON "payload"."_pages_v" USING btree ("version_page_type_id");
  CREATE INDEX "payload_locked_documents_rels_page_types_id_idx" ON "payload"."payload_locked_documents_rels" USING btree ("page_types_id");`)

  // dynamic-pages.md §7: every site gets the page types its old templates stood for, with the
  // same behaviour and defaults; every page, version and archive block then points at its type.
  await db.execute(sql`
  INSERT INTO "payload"."page_types"
    ("site_id", "name", "key", "article", "carrier_review", "homepage",
     "defaults_page_style", "defaults_schema_type", "defaults_block_context", "defaults_structured_data")
  SELECT s.id, t.name, t.key, t.article, t.carrier_review, t.homepage,
         t.page_style::"payload"."enum_page_types_defaults_page_style",
         t.schema_type::"payload"."enum_page_types_defaults_schema_type",
         t.block_context::"payload"."enum_page_types_defaults_block_context",
         t.structured_data::"payload"."enum_page_types_defaults_structured_data"
  FROM "payload"."sites" s
  CROSS JOIN (VALUES
    ('Home', 'home', false, false, true, 'home', NULL, 'none', 'none'),
    ('About', 'about', false, false, false, 'about', 'AboutPage', 'none', 'aboutPage'),
    ('Knowledge hub', 'blog', false, false, false, 'hub', NULL, 'none', 'collectionPage'),
    ('Archive', 'archive', false, false, false, 'archive', NULL, 'none', 'collectionPage'),
    ('Insurance guide', 'insurance', true, false, false, 'article', NULL, 'product', 'article'),
    ('Carrier review', 'carrier', true, true, false, 'article', 'Article', 'carrier', 'none'),
    ('Legal', 'legal', false, false, false, 'legal', 'WebPage', 'none', 'webPage')
  ) AS t(name, key, article, carrier_review, homepage, page_style, schema_type, block_context, structured_data)
  ON CONFLICT DO NOTHING;

  UPDATE "payload"."pages" p SET "page_type_id" = t.id
  FROM "payload"."page_types" t
  WHERE t.site_id = p.site_id AND t.key = p.template::text;

  UPDATE "payload"."_pages_v" v SET "version_page_type_id" = t.id
  FROM "payload"."page_types" t
  WHERE t.site_id = v.version_site_id AND t.key = v.version_template::text;

  UPDATE "payload"."pages_b_archive" b SET "only_type_id" = t.id
  FROM "payload"."pages" p, "payload"."page_types" t
  WHERE p.id = b._parent_id AND t.site_id = p.site_id AND t.key = b.only_template::text;

  UPDATE "payload"."__pages_v_b_archive_v" b SET "only_type_id" = t.id
  FROM "payload"."_pages_v" v, "payload"."page_types" t
  WHERE v.id = b._parent_id AND t.site_id = v.version_site_id AND t.key = b.only_template::text;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "payload"."page_types_allowed_blocks" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."page_types" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "payload"."page_types_allowed_blocks" CASCADE;
  DROP TABLE "payload"."page_types" CASCADE;
  ALTER TABLE "payload"."pages_b_archive" DROP CONSTRAINT "pages_b_archive_only_type_id_page_types_id_fk";
  
  ALTER TABLE "payload"."pages" DROP CONSTRAINT "pages_page_type_id_page_types_id_fk";
  
  ALTER TABLE "payload"."__pages_v_b_archive_v" DROP CONSTRAINT "__pages_v_b_archive_v_only_type_id_page_types_id_fk";
  
  ALTER TABLE "payload"."_pages_v" DROP CONSTRAINT "_pages_v_version_page_type_id_page_types_id_fk";
  
  ALTER TABLE "payload"."payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_page_types_fk";
  
  DROP INDEX "payload"."pages_b_archive_only_type_idx";
  DROP INDEX "payload"."pages_page_type_idx";
  DROP INDEX "payload"."__pages_v_b_archive_v_only_type_idx";
  DROP INDEX "payload"."_pages_v_version_version_page_type_idx";
  DROP INDEX "payload"."payload_locked_documents_rels_page_types_id_idx";
  ALTER TABLE "payload"."pages" ALTER COLUMN "template" SET DEFAULT 'insurance';
  ALTER TABLE "payload"."_pages_v" ALTER COLUMN "version_template" SET DEFAULT 'insurance';
  ALTER TABLE "payload"."pages_b_archive" DROP COLUMN "only_type_id";
  ALTER TABLE "payload"."pages" DROP COLUMN "page_type_id";
  ALTER TABLE "payload"."pages" DROP COLUMN "structured_data";
  ALTER TABLE "payload"."__pages_v_b_archive_v" DROP COLUMN "only_type_id";
  ALTER TABLE "payload"."_pages_v" DROP COLUMN "version_page_type_id";
  ALTER TABLE "payload"."_pages_v" DROP COLUMN "version_structured_data";
  ALTER TABLE "payload"."payload_locked_documents_rels" DROP COLUMN "page_types_id";
  DROP TYPE "payload"."enum_pages_structured_data";
  DROP TYPE "payload"."enum__pages_v_version_structured_data";
  DROP TYPE "payload"."enum_page_types_allowed_blocks";
  DROP TYPE "payload"."enum_page_types_defaults_page_style";
  DROP TYPE "payload"."enum_page_types_defaults_schema_type";
  DROP TYPE "payload"."enum_page_types_defaults_block_context";
  DROP TYPE "payload"."enum_page_types_defaults_structured_data";`)
}
