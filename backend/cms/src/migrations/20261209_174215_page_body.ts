import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres';

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "payload"."enum_pages_b_hero_hero_type" AS ENUM('hero-1', 'hero-2', 'hero-3', 'hero-4');
  CREATE TYPE "payload"."enum_pages_b_hero_hero_style" AS ENUM('dark', 'light');
  CREATE TYPE "payload"."enum_pages_b_hero_cta_type" AS ENUM('zipform', 'link', 'none');
  CREATE TYPE "payload"."enum_pages_b_hero_style_space_above" AS ENUM('none', 'small', 'medium', 'large');
  CREATE TYPE "payload"."enum_pages_b_hero_style_space_below" AS ENUM('none', 'small', 'medium', 'large');
  CREATE TYPE "payload"."enum_pages_b_hero_style_hide_on" AS ENUM('phone', 'desktop');
  CREATE TYPE "payload"."enum_pages_b_article_groups_bg_color" AS ENUM('dark', 'medium', 'light');
  CREATE TYPE "payload"."enum_pages_b_article_groups_padding" AS ENUM('none', 'small', 'medium', 'large', 'regular');
  CREATE TYPE "payload"."enum_pages_b_article_related_mode" AS ENUM('auto', 'manual');
  CREATE TYPE "payload"."enum_pages_b_article_related_card_layout" AS ENUM('list', 'grid');
  CREATE TYPE "payload"."enum_pages_b_article_style_space_above" AS ENUM('none', 'small', 'medium', 'large');
  CREATE TYPE "payload"."enum_pages_b_article_style_space_below" AS ENUM('none', 'small', 'medium', 'large');
  CREATE TYPE "payload"."enum_pages_b_article_style_hide_on" AS ENUM('phone', 'desktop');
  CREATE TYPE "payload"."enum_pages_b_hub_lists_layout" AS ENUM('featured', 'grid', 'list');
  CREATE TYPE "payload"."enum_pages_b_hub_style_space_above" AS ENUM('none', 'small', 'medium', 'large');
  CREATE TYPE "payload"."enum_pages_b_hub_style_space_below" AS ENUM('none', 'small', 'medium', 'large');
  CREATE TYPE "payload"."enum_pages_b_hub_style_hide_on" AS ENUM('phone', 'desktop');
  CREATE TYPE "payload"."enum_pages_b_archive_only_template" AS ENUM('insurance', 'carrier');
  CREATE TYPE "payload"."enum_pages_b_archive_style_space_above" AS ENUM('none', 'small', 'medium', 'large');
  CREATE TYPE "payload"."enum_pages_b_archive_style_space_below" AS ENUM('none', 'small', 'medium', 'large');
  CREATE TYPE "payload"."enum_pages_b_archive_style_hide_on" AS ENUM('phone', 'desktop');
  CREATE TYPE "payload"."enum_pages_b_legal_style_space_above" AS ENUM('none', 'small', 'medium', 'large');
  CREATE TYPE "payload"."enum_pages_b_legal_style_space_below" AS ENUM('none', 'small', 'medium', 'large');
  CREATE TYPE "payload"."enum_pages_b_legal_style_hide_on" AS ENUM('phone', 'desktop');
  CREATE TYPE "payload"."enum_pages_b_columns_b_col_items_headline_size" AS ENUM('headingXL', 'headingMD');
  CREATE TYPE "payload"."enum_pages_b_columns_b_col_items_text_align" AS ENUM('left', 'center', 'right');
  CREATE TYPE "payload"."enum_pages_b_columns_type" AS ENUM('row', 'col');
  CREATE TYPE "payload"."enum_pages_b_columns_layout" AS ENUM('1', '2');
  CREATE TYPE "payload"."enum_pages_b_columns_bg_color" AS ENUM('dark', 'medium', 'light');
  CREATE TYPE "payload"."enum_pages_b_columns_style_space_above" AS ENUM('none', 'small', 'medium', 'large');
  CREATE TYPE "payload"."enum_pages_b_columns_style_space_below" AS ENUM('none', 'small', 'medium', 'large');
  CREATE TYPE "payload"."enum_pages_b_columns_style_hide_on" AS ENUM('phone', 'desktop');
  CREATE TYPE "payload"."enum_pages_page_style" AS ENUM('home', 'about', 'hub', 'archive', 'article', 'legal');
  CREATE TYPE "payload"."enum_pages_schema_type" AS ENUM('Article', 'AboutPage', 'WebPage');
  CREATE TYPE "payload"."enum_pages_block_context" AS ENUM('none', 'product', 'carrier');
  CREATE TYPE "payload"."enum___pages_v_b_hero_v_hero_type" AS ENUM('hero-1', 'hero-2', 'hero-3', 'hero-4');
  CREATE TYPE "payload"."enum___pages_v_b_hero_v_hero_style" AS ENUM('dark', 'light');
  CREATE TYPE "payload"."enum___pages_v_b_hero_v_cta_type" AS ENUM('zipform', 'link', 'none');
  CREATE TYPE "payload"."enum___pages_v_b_hero_v_style_space_above" AS ENUM('none', 'small', 'medium', 'large');
  CREATE TYPE "payload"."enum___pages_v_b_hero_v_style_space_below" AS ENUM('none', 'small', 'medium', 'large');
  CREATE TYPE "payload"."enum___pages_v_b_hero_v_style_hide_on" AS ENUM('phone', 'desktop');
  CREATE TYPE "payload"."enum___pages_v_b_article_v_groups_bg_color" AS ENUM('dark', 'medium', 'light');
  CREATE TYPE "payload"."enum___pages_v_b_article_v_groups_padding" AS ENUM('none', 'small', 'medium', 'large', 'regular');
  CREATE TYPE "payload"."enum___pages_v_b_article_v_related_mode" AS ENUM('auto', 'manual');
  CREATE TYPE "payload"."enum___pages_v_b_article_v_related_card_layout" AS ENUM('list', 'grid');
  CREATE TYPE "payload"."enum___pages_v_b_article_v_style_space_above" AS ENUM('none', 'small', 'medium', 'large');
  CREATE TYPE "payload"."enum___pages_v_b_article_v_style_space_below" AS ENUM('none', 'small', 'medium', 'large');
  CREATE TYPE "payload"."enum___pages_v_b_article_v_style_hide_on" AS ENUM('phone', 'desktop');
  CREATE TYPE "payload"."enum___pages_v_b_hub_v_lists_layout" AS ENUM('featured', 'grid', 'list');
  CREATE TYPE "payload"."enum___pages_v_b_hub_v_style_space_above" AS ENUM('none', 'small', 'medium', 'large');
  CREATE TYPE "payload"."enum___pages_v_b_hub_v_style_space_below" AS ENUM('none', 'small', 'medium', 'large');
  CREATE TYPE "payload"."enum___pages_v_b_hub_v_style_hide_on" AS ENUM('phone', 'desktop');
  CREATE TYPE "payload"."enum___pages_v_b_archive_v_only_template" AS ENUM('insurance', 'carrier');
  CREATE TYPE "payload"."enum___pages_v_b_archive_v_style_space_above" AS ENUM('none', 'small', 'medium', 'large');
  CREATE TYPE "payload"."enum___pages_v_b_archive_v_style_space_below" AS ENUM('none', 'small', 'medium', 'large');
  CREATE TYPE "payload"."enum___pages_v_b_archive_v_style_hide_on" AS ENUM('phone', 'desktop');
  CREATE TYPE "payload"."enum___pages_v_b_legal_v_style_space_above" AS ENUM('none', 'small', 'medium', 'large');
  CREATE TYPE "payload"."enum___pages_v_b_legal_v_style_space_below" AS ENUM('none', 'small', 'medium', 'large');
  CREATE TYPE "payload"."enum___pages_v_b_legal_v_style_hide_on" AS ENUM('phone', 'desktop');
  CREATE TYPE "payload"."enum____pages_v_b_columns_v_b_col_items_v_headline_size" AS ENUM('headingXL', 'headingMD');
  CREATE TYPE "payload"."enum____pages_v_b_columns_v_b_col_items_v_text_align" AS ENUM('left', 'center', 'right');
  CREATE TYPE "payload"."enum___pages_v_b_columns_v_type" AS ENUM('row', 'col');
  CREATE TYPE "payload"."enum___pages_v_b_columns_v_layout" AS ENUM('1', '2');
  CREATE TYPE "payload"."enum___pages_v_b_columns_v_bg_color" AS ENUM('dark', 'medium', 'light');
  CREATE TYPE "payload"."enum___pages_v_b_columns_v_style_space_above" AS ENUM('none', 'small', 'medium', 'large');
  CREATE TYPE "payload"."enum___pages_v_b_columns_v_style_space_below" AS ENUM('none', 'small', 'medium', 'large');
  CREATE TYPE "payload"."enum___pages_v_b_columns_v_style_hide_on" AS ENUM('phone', 'desktop');
  CREATE TYPE "payload"."enum__pages_v_version_page_style" AS ENUM('home', 'about', 'hub', 'archive', 'article', 'legal');
  CREATE TYPE "payload"."enum__pages_v_version_schema_type" AS ENUM('Article', 'AboutPage', 'WebPage');
  CREATE TYPE "payload"."enum__pages_v_version_block_context" AS ENUM('none', 'product', 'carrier');
  CREATE TABLE "payload"."pages_b_hero_form" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"button_text" varchar,
  	"pass_query_string" boolean
  );
  
  CREATE TABLE "payload"."pages_b_hero_hero_highlights" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"icon_id" integer,
  	"text" varchar
  );
  
  CREATE TABLE "payload"."pages_b_hero" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"hero_type" "payload"."enum_pages_b_hero_hero_type",
  	"hero_style" "payload"."enum_pages_b_hero_hero_style",
  	"cta_type" "payload"."enum_pages_b_hero_cta_type",
  	"heading" varchar,
  	"subheading" varchar,
  	"image_id" integer,
  	"disclaimer" jsonb,
  	"hero_author" boolean,
  	"hero_breadcrumb" boolean,
  	"hero_disclaimer" boolean,
  	"hero_publish" boolean,
  	"style_space_above" "payload"."enum_pages_b_hero_style_space_above",
  	"style_space_below" "payload"."enum_pages_b_hero_style_space_below",
  	"style_hide_on" "payload"."enum_pages_b_hero_style_hide_on",
  	"style_anchor" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "payload"."pages_b_article_groups" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"bg_color" "payload"."enum_pages_b_article_groups_bg_color",
  	"padding" "payload"."enum_pages_b_article_groups_padding"
  );
  
  CREATE TABLE "payload"."pages_b_article" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"show_last_updated_below_hero" boolean,
  	"related_mode" "payload"."enum_pages_b_article_related_mode" DEFAULT 'auto',
  	"related_card_layout" "payload"."enum_pages_b_article_related_card_layout",
  	"style_space_above" "payload"."enum_pages_b_article_style_space_above",
  	"style_space_below" "payload"."enum_pages_b_article_style_space_below",
  	"style_hide_on" "payload"."enum_pages_b_article_style_hide_on",
  	"style_anchor" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "payload"."pages_b_hub_lists" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"tag" varchar,
  	"layout" "payload"."enum_pages_b_hub_lists_layout"
  );
  
  CREATE TABLE "payload"."pages_b_hub" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"style_space_above" "payload"."enum_pages_b_hub_style_space_above",
  	"style_space_below" "payload"."enum_pages_b_hub_style_space_below",
  	"style_hide_on" "payload"."enum_pages_b_hub_style_hide_on",
  	"style_anchor" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "payload"."pages_b_archive" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"per_page" numeric DEFAULT 10,
  	"only_template" "payload"."enum_pages_b_archive_only_template",
  	"style_space_above" "payload"."enum_pages_b_archive_style_space_above",
  	"style_space_below" "payload"."enum_pages_b_archive_style_space_below",
  	"style_hide_on" "payload"."enum_pages_b_archive_style_hide_on",
  	"style_anchor" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "payload"."pages_b_legal" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"subtitle" varchar,
  	"effective_date" timestamp(3) with time zone,
  	"last_updated" timestamp(3) with time zone,
  	"content" jsonb,
  	"style_space_above" "payload"."enum_pages_b_legal_style_space_above",
  	"style_space_below" "payload"."enum_pages_b_legal_style_space_below",
  	"style_hide_on" "payload"."enum_pages_b_legal_style_hide_on",
  	"style_anchor" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "payload"."pages_b_columns_b_col_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"headline" varchar,
  	"headline_size" "payload"."enum_pages_b_columns_b_col_items_headline_size",
  	"text_align" "payload"."enum_pages_b_columns_b_col_items_text_align",
  	"subheadline" jsonb,
  	"paragraph" jsonb,
  	"image_id" integer
  );
  
  CREATE TABLE "payload"."pages_b_columns" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"type" "payload"."enum_pages_b_columns_type",
  	"layout" "payload"."enum_pages_b_columns_layout",
  	"bg_color" "payload"."enum_pages_b_columns_bg_color",
  	"style_space_above" "payload"."enum_pages_b_columns_style_space_above",
  	"style_space_below" "payload"."enum_pages_b_columns_style_space_below",
  	"style_hide_on" "payload"."enum_pages_b_columns_style_hide_on",
  	"style_anchor" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "payload"."__pages_v_b_hero_v_form" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"button_text" varchar,
  	"pass_query_string" boolean,
  	"_uuid" varchar
  );
  
  CREATE TABLE "payload"."__pages_v_b_hero_v_hero_highlights" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"icon_id" integer,
  	"text" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "payload"."__pages_v_b_hero_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"hero_type" "payload"."enum___pages_v_b_hero_v_hero_type",
  	"hero_style" "payload"."enum___pages_v_b_hero_v_hero_style",
  	"cta_type" "payload"."enum___pages_v_b_hero_v_cta_type",
  	"heading" varchar,
  	"subheading" varchar,
  	"image_id" integer,
  	"disclaimer" jsonb,
  	"hero_author" boolean,
  	"hero_breadcrumb" boolean,
  	"hero_disclaimer" boolean,
  	"hero_publish" boolean,
  	"style_space_above" "payload"."enum___pages_v_b_hero_v_style_space_above",
  	"style_space_below" "payload"."enum___pages_v_b_hero_v_style_space_below",
  	"style_hide_on" "payload"."enum___pages_v_b_hero_v_style_hide_on",
  	"style_anchor" varchar,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "payload"."__pages_v_b_article_v_groups" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"bg_color" "payload"."enum___pages_v_b_article_v_groups_bg_color",
  	"padding" "payload"."enum___pages_v_b_article_v_groups_padding",
  	"_uuid" varchar
  );
  
  CREATE TABLE "payload"."__pages_v_b_article_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"show_last_updated_below_hero" boolean,
  	"related_mode" "payload"."enum___pages_v_b_article_v_related_mode" DEFAULT 'auto',
  	"related_card_layout" "payload"."enum___pages_v_b_article_v_related_card_layout",
  	"style_space_above" "payload"."enum___pages_v_b_article_v_style_space_above",
  	"style_space_below" "payload"."enum___pages_v_b_article_v_style_space_below",
  	"style_hide_on" "payload"."enum___pages_v_b_article_v_style_hide_on",
  	"style_anchor" varchar,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "payload"."__pages_v_b_hub_v_lists" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"tag" varchar,
  	"layout" "payload"."enum___pages_v_b_hub_v_lists_layout",
  	"_uuid" varchar
  );
  
  CREATE TABLE "payload"."__pages_v_b_hub_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"style_space_above" "payload"."enum___pages_v_b_hub_v_style_space_above",
  	"style_space_below" "payload"."enum___pages_v_b_hub_v_style_space_below",
  	"style_hide_on" "payload"."enum___pages_v_b_hub_v_style_hide_on",
  	"style_anchor" varchar,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "payload"."__pages_v_b_archive_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"per_page" numeric DEFAULT 10,
  	"only_template" "payload"."enum___pages_v_b_archive_v_only_template",
  	"style_space_above" "payload"."enum___pages_v_b_archive_v_style_space_above",
  	"style_space_below" "payload"."enum___pages_v_b_archive_v_style_space_below",
  	"style_hide_on" "payload"."enum___pages_v_b_archive_v_style_hide_on",
  	"style_anchor" varchar,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "payload"."__pages_v_b_legal_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"subtitle" varchar,
  	"effective_date" timestamp(3) with time zone,
  	"last_updated" timestamp(3) with time zone,
  	"content" jsonb,
  	"style_space_above" "payload"."enum___pages_v_b_legal_v_style_space_above",
  	"style_space_below" "payload"."enum___pages_v_b_legal_v_style_space_below",
  	"style_hide_on" "payload"."enum___pages_v_b_legal_v_style_hide_on",
  	"style_anchor" varchar,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "payload"."___pages_v_b_columns_v_b_col_items_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"headline" varchar,
  	"headline_size" "payload"."enum____pages_v_b_columns_v_b_col_items_v_headline_size",
  	"text_align" "payload"."enum____pages_v_b_columns_v_b_col_items_v_text_align",
  	"subheadline" jsonb,
  	"paragraph" jsonb,
  	"image_id" integer,
  	"_uuid" varchar
  );
  
  CREATE TABLE "payload"."__pages_v_b_columns_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"type" "payload"."enum___pages_v_b_columns_v_type",
  	"layout" "payload"."enum___pages_v_b_columns_v_layout",
  	"bg_color" "payload"."enum___pages_v_b_columns_v_bg_color",
  	"style_space_above" "payload"."enum___pages_v_b_columns_v_style_space_above",
  	"style_space_below" "payload"."enum___pages_v_b_columns_v_style_space_below",
  	"style_hide_on" "payload"."enum___pages_v_b_columns_v_style_hide_on",
  	"style_anchor" varchar,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  ALTER TABLE "payload"."pages" ADD COLUMN "page_style" "payload"."enum_pages_page_style";
  ALTER TABLE "payload"."pages" ADD COLUMN "schema_type" "payload"."enum_pages_schema_type";
  ALTER TABLE "payload"."pages" ADD COLUMN "block_context" "payload"."enum_pages_block_context";
  ALTER TABLE "payload"."_pages_v" ADD COLUMN "version_page_style" "payload"."enum__pages_v_version_page_style";
  ALTER TABLE "payload"."_pages_v" ADD COLUMN "version_schema_type" "payload"."enum__pages_v_version_schema_type";
  ALTER TABLE "payload"."_pages_v" ADD COLUMN "version_block_context" "payload"."enum__pages_v_version_block_context";
  ALTER TABLE "payload"."pages_b_hero_form" ADD CONSTRAINT "pages_b_hero_form_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."pages_b_hero"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."pages_b_hero_hero_highlights" ADD CONSTRAINT "pages_b_hero_hero_highlights_icon_id_media_id_fk" FOREIGN KEY ("icon_id") REFERENCES "payload"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."pages_b_hero_hero_highlights" ADD CONSTRAINT "pages_b_hero_hero_highlights_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."pages_b_hero"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."pages_b_hero" ADD CONSTRAINT "pages_b_hero_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "payload"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."pages_b_hero" ADD CONSTRAINT "pages_b_hero_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."pages_b_article_groups" ADD CONSTRAINT "pages_b_article_groups_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."pages_b_article"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."pages_b_article" ADD CONSTRAINT "pages_b_article_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."pages_b_hub_lists" ADD CONSTRAINT "pages_b_hub_lists_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."pages_b_hub"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."pages_b_hub" ADD CONSTRAINT "pages_b_hub_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."pages_b_archive" ADD CONSTRAINT "pages_b_archive_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."pages_b_legal" ADD CONSTRAINT "pages_b_legal_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."pages_b_columns_b_col_items" ADD CONSTRAINT "pages_b_columns_b_col_items_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "payload"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."pages_b_columns_b_col_items" ADD CONSTRAINT "pages_b_columns_b_col_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."pages_b_columns"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."pages_b_columns" ADD CONSTRAINT "pages_b_columns_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."__pages_v_b_hero_v_form" ADD CONSTRAINT "__pages_v_b_hero_v_form_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."__pages_v_b_hero_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."__pages_v_b_hero_v_hero_highlights" ADD CONSTRAINT "__pages_v_b_hero_v_hero_highlights_icon_id_media_id_fk" FOREIGN KEY ("icon_id") REFERENCES "payload"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."__pages_v_b_hero_v_hero_highlights" ADD CONSTRAINT "__pages_v_b_hero_v_hero_highlights_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."__pages_v_b_hero_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."__pages_v_b_hero_v" ADD CONSTRAINT "__pages_v_b_hero_v_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "payload"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."__pages_v_b_hero_v" ADD CONSTRAINT "__pages_v_b_hero_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."__pages_v_b_article_v_groups" ADD CONSTRAINT "__pages_v_b_article_v_groups_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."__pages_v_b_article_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."__pages_v_b_article_v" ADD CONSTRAINT "__pages_v_b_article_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."__pages_v_b_hub_v_lists" ADD CONSTRAINT "__pages_v_b_hub_v_lists_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."__pages_v_b_hub_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."__pages_v_b_hub_v" ADD CONSTRAINT "__pages_v_b_hub_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."__pages_v_b_archive_v" ADD CONSTRAINT "__pages_v_b_archive_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."__pages_v_b_legal_v" ADD CONSTRAINT "__pages_v_b_legal_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."___pages_v_b_columns_v_b_col_items_v" ADD CONSTRAINT "___pages_v_b_columns_v_b_col_items_v_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "payload"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."___pages_v_b_columns_v_b_col_items_v" ADD CONSTRAINT "___pages_v_b_columns_v_b_col_items_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."__pages_v_b_columns_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."__pages_v_b_columns_v" ADD CONSTRAINT "__pages_v_b_columns_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "pages_b_hero_form_order_idx" ON "payload"."pages_b_hero_form" USING btree ("_order");
  CREATE INDEX "pages_b_hero_form_parent_id_idx" ON "payload"."pages_b_hero_form" USING btree ("_parent_id");
  CREATE INDEX "pages_b_hero_hero_highlights_order_idx" ON "payload"."pages_b_hero_hero_highlights" USING btree ("_order");
  CREATE INDEX "pages_b_hero_hero_highlights_parent_id_idx" ON "payload"."pages_b_hero_hero_highlights" USING btree ("_parent_id");
  CREATE INDEX "pages_b_hero_hero_highlights_icon_idx" ON "payload"."pages_b_hero_hero_highlights" USING btree ("icon_id");
  CREATE INDEX "pages_b_hero_order_idx" ON "payload"."pages_b_hero" USING btree ("_order");
  CREATE INDEX "pages_b_hero_parent_id_idx" ON "payload"."pages_b_hero" USING btree ("_parent_id");
  CREATE INDEX "pages_b_hero_path_idx" ON "payload"."pages_b_hero" USING btree ("_path");
  CREATE INDEX "pages_b_hero_image_idx" ON "payload"."pages_b_hero" USING btree ("image_id");
  CREATE INDEX "pages_b_article_groups_order_idx" ON "payload"."pages_b_article_groups" USING btree ("_order");
  CREATE INDEX "pages_b_article_groups_parent_id_idx" ON "payload"."pages_b_article_groups" USING btree ("_parent_id");
  CREATE INDEX "pages_b_article_order_idx" ON "payload"."pages_b_article" USING btree ("_order");
  CREATE INDEX "pages_b_article_parent_id_idx" ON "payload"."pages_b_article" USING btree ("_parent_id");
  CREATE INDEX "pages_b_article_path_idx" ON "payload"."pages_b_article" USING btree ("_path");
  CREATE INDEX "pages_b_hub_lists_order_idx" ON "payload"."pages_b_hub_lists" USING btree ("_order");
  CREATE INDEX "pages_b_hub_lists_parent_id_idx" ON "payload"."pages_b_hub_lists" USING btree ("_parent_id");
  CREATE INDEX "pages_b_hub_order_idx" ON "payload"."pages_b_hub" USING btree ("_order");
  CREATE INDEX "pages_b_hub_parent_id_idx" ON "payload"."pages_b_hub" USING btree ("_parent_id");
  CREATE INDEX "pages_b_hub_path_idx" ON "payload"."pages_b_hub" USING btree ("_path");
  CREATE INDEX "pages_b_archive_order_idx" ON "payload"."pages_b_archive" USING btree ("_order");
  CREATE INDEX "pages_b_archive_parent_id_idx" ON "payload"."pages_b_archive" USING btree ("_parent_id");
  CREATE INDEX "pages_b_archive_path_idx" ON "payload"."pages_b_archive" USING btree ("_path");
  CREATE INDEX "pages_b_legal_order_idx" ON "payload"."pages_b_legal" USING btree ("_order");
  CREATE INDEX "pages_b_legal_parent_id_idx" ON "payload"."pages_b_legal" USING btree ("_parent_id");
  CREATE INDEX "pages_b_legal_path_idx" ON "payload"."pages_b_legal" USING btree ("_path");
  CREATE INDEX "pages_b_columns_b_col_items_order_idx" ON "payload"."pages_b_columns_b_col_items" USING btree ("_order");
  CREATE INDEX "pages_b_columns_b_col_items_parent_id_idx" ON "payload"."pages_b_columns_b_col_items" USING btree ("_parent_id");
  CREATE INDEX "pages_b_columns_b_col_items_image_idx" ON "payload"."pages_b_columns_b_col_items" USING btree ("image_id");
  CREATE INDEX "pages_b_columns_order_idx" ON "payload"."pages_b_columns" USING btree ("_order");
  CREATE INDEX "pages_b_columns_parent_id_idx" ON "payload"."pages_b_columns" USING btree ("_parent_id");
  CREATE INDEX "pages_b_columns_path_idx" ON "payload"."pages_b_columns" USING btree ("_path");
  CREATE INDEX "__pages_v_b_hero_v_form_order_idx" ON "payload"."__pages_v_b_hero_v_form" USING btree ("_order");
  CREATE INDEX "__pages_v_b_hero_v_form_parent_id_idx" ON "payload"."__pages_v_b_hero_v_form" USING btree ("_parent_id");
  CREATE INDEX "__pages_v_b_hero_v_hero_highlights_order_idx" ON "payload"."__pages_v_b_hero_v_hero_highlights" USING btree ("_order");
  CREATE INDEX "__pages_v_b_hero_v_hero_highlights_parent_id_idx" ON "payload"."__pages_v_b_hero_v_hero_highlights" USING btree ("_parent_id");
  CREATE INDEX "__pages_v_b_hero_v_hero_highlights_icon_idx" ON "payload"."__pages_v_b_hero_v_hero_highlights" USING btree ("icon_id");
  CREATE INDEX "__pages_v_b_hero_v_order_idx" ON "payload"."__pages_v_b_hero_v" USING btree ("_order");
  CREATE INDEX "__pages_v_b_hero_v_parent_id_idx" ON "payload"."__pages_v_b_hero_v" USING btree ("_parent_id");
  CREATE INDEX "__pages_v_b_hero_v_path_idx" ON "payload"."__pages_v_b_hero_v" USING btree ("_path");
  CREATE INDEX "__pages_v_b_hero_v_image_idx" ON "payload"."__pages_v_b_hero_v" USING btree ("image_id");
  CREATE INDEX "__pages_v_b_article_v_groups_order_idx" ON "payload"."__pages_v_b_article_v_groups" USING btree ("_order");
  CREATE INDEX "__pages_v_b_article_v_groups_parent_id_idx" ON "payload"."__pages_v_b_article_v_groups" USING btree ("_parent_id");
  CREATE INDEX "__pages_v_b_article_v_order_idx" ON "payload"."__pages_v_b_article_v" USING btree ("_order");
  CREATE INDEX "__pages_v_b_article_v_parent_id_idx" ON "payload"."__pages_v_b_article_v" USING btree ("_parent_id");
  CREATE INDEX "__pages_v_b_article_v_path_idx" ON "payload"."__pages_v_b_article_v" USING btree ("_path");
  CREATE INDEX "__pages_v_b_hub_v_lists_order_idx" ON "payload"."__pages_v_b_hub_v_lists" USING btree ("_order");
  CREATE INDEX "__pages_v_b_hub_v_lists_parent_id_idx" ON "payload"."__pages_v_b_hub_v_lists" USING btree ("_parent_id");
  CREATE INDEX "__pages_v_b_hub_v_order_idx" ON "payload"."__pages_v_b_hub_v" USING btree ("_order");
  CREATE INDEX "__pages_v_b_hub_v_parent_id_idx" ON "payload"."__pages_v_b_hub_v" USING btree ("_parent_id");
  CREATE INDEX "__pages_v_b_hub_v_path_idx" ON "payload"."__pages_v_b_hub_v" USING btree ("_path");
  CREATE INDEX "__pages_v_b_archive_v_order_idx" ON "payload"."__pages_v_b_archive_v" USING btree ("_order");
  CREATE INDEX "__pages_v_b_archive_v_parent_id_idx" ON "payload"."__pages_v_b_archive_v" USING btree ("_parent_id");
  CREATE INDEX "__pages_v_b_archive_v_path_idx" ON "payload"."__pages_v_b_archive_v" USING btree ("_path");
  CREATE INDEX "__pages_v_b_legal_v_order_idx" ON "payload"."__pages_v_b_legal_v" USING btree ("_order");
  CREATE INDEX "__pages_v_b_legal_v_parent_id_idx" ON "payload"."__pages_v_b_legal_v" USING btree ("_parent_id");
  CREATE INDEX "__pages_v_b_legal_v_path_idx" ON "payload"."__pages_v_b_legal_v" USING btree ("_path");
  CREATE INDEX "___pages_v_b_columns_v_b_col_items_v_order_idx" ON "payload"."___pages_v_b_columns_v_b_col_items_v" USING btree ("_order");
  CREATE INDEX "___pages_v_b_columns_v_b_col_items_v_parent_id_idx" ON "payload"."___pages_v_b_columns_v_b_col_items_v" USING btree ("_parent_id");
  CREATE INDEX "___pages_v_b_columns_v_b_col_items_v_image_idx" ON "payload"."___pages_v_b_columns_v_b_col_items_v" USING btree ("image_id");
  CREATE INDEX "__pages_v_b_columns_v_order_idx" ON "payload"."__pages_v_b_columns_v" USING btree ("_order");
  CREATE INDEX "__pages_v_b_columns_v_parent_id_idx" ON "payload"."__pages_v_b_columns_v" USING btree ("_parent_id");
  CREATE INDEX "__pages_v_b_columns_v_path_idx" ON "payload"."__pages_v_b_columns_v" USING btree ("_path");`);
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "payload"."pages_b_hero_form" CASCADE;
  DROP TABLE "payload"."pages_b_hero_hero_highlights" CASCADE;
  DROP TABLE "payload"."pages_b_hero" CASCADE;
  DROP TABLE "payload"."pages_b_article_groups" CASCADE;
  DROP TABLE "payload"."pages_b_article" CASCADE;
  DROP TABLE "payload"."pages_b_hub_lists" CASCADE;
  DROP TABLE "payload"."pages_b_hub" CASCADE;
  DROP TABLE "payload"."pages_b_archive" CASCADE;
  DROP TABLE "payload"."pages_b_legal" CASCADE;
  DROP TABLE "payload"."pages_b_columns_b_col_items" CASCADE;
  DROP TABLE "payload"."pages_b_columns" CASCADE;
  DROP TABLE "payload"."__pages_v_b_hero_v_form" CASCADE;
  DROP TABLE "payload"."__pages_v_b_hero_v_hero_highlights" CASCADE;
  DROP TABLE "payload"."__pages_v_b_hero_v" CASCADE;
  DROP TABLE "payload"."__pages_v_b_article_v_groups" CASCADE;
  DROP TABLE "payload"."__pages_v_b_article_v" CASCADE;
  DROP TABLE "payload"."__pages_v_b_hub_v_lists" CASCADE;
  DROP TABLE "payload"."__pages_v_b_hub_v" CASCADE;
  DROP TABLE "payload"."__pages_v_b_archive_v" CASCADE;
  DROP TABLE "payload"."__pages_v_b_legal_v" CASCADE;
  DROP TABLE "payload"."___pages_v_b_columns_v_b_col_items_v" CASCADE;
  DROP TABLE "payload"."__pages_v_b_columns_v" CASCADE;
  ALTER TABLE "payload"."pages" DROP COLUMN "page_style";
  ALTER TABLE "payload"."pages" DROP COLUMN "schema_type";
  ALTER TABLE "payload"."pages" DROP COLUMN "block_context";
  ALTER TABLE "payload"."_pages_v" DROP COLUMN "version_page_style";
  ALTER TABLE "payload"."_pages_v" DROP COLUMN "version_schema_type";
  ALTER TABLE "payload"."_pages_v" DROP COLUMN "version_block_context";
  DROP TYPE "payload"."enum_pages_b_hero_hero_type";
  DROP TYPE "payload"."enum_pages_b_hero_hero_style";
  DROP TYPE "payload"."enum_pages_b_hero_cta_type";
  DROP TYPE "payload"."enum_pages_b_hero_style_space_above";
  DROP TYPE "payload"."enum_pages_b_hero_style_space_below";
  DROP TYPE "payload"."enum_pages_b_hero_style_hide_on";
  DROP TYPE "payload"."enum_pages_b_article_groups_bg_color";
  DROP TYPE "payload"."enum_pages_b_article_groups_padding";
  DROP TYPE "payload"."enum_pages_b_article_related_mode";
  DROP TYPE "payload"."enum_pages_b_article_related_card_layout";
  DROP TYPE "payload"."enum_pages_b_article_style_space_above";
  DROP TYPE "payload"."enum_pages_b_article_style_space_below";
  DROP TYPE "payload"."enum_pages_b_article_style_hide_on";
  DROP TYPE "payload"."enum_pages_b_hub_lists_layout";
  DROP TYPE "payload"."enum_pages_b_hub_style_space_above";
  DROP TYPE "payload"."enum_pages_b_hub_style_space_below";
  DROP TYPE "payload"."enum_pages_b_hub_style_hide_on";
  DROP TYPE "payload"."enum_pages_b_archive_only_template";
  DROP TYPE "payload"."enum_pages_b_archive_style_space_above";
  DROP TYPE "payload"."enum_pages_b_archive_style_space_below";
  DROP TYPE "payload"."enum_pages_b_archive_style_hide_on";
  DROP TYPE "payload"."enum_pages_b_legal_style_space_above";
  DROP TYPE "payload"."enum_pages_b_legal_style_space_below";
  DROP TYPE "payload"."enum_pages_b_legal_style_hide_on";
  DROP TYPE "payload"."enum_pages_b_columns_b_col_items_headline_size";
  DROP TYPE "payload"."enum_pages_b_columns_b_col_items_text_align";
  DROP TYPE "payload"."enum_pages_b_columns_type";
  DROP TYPE "payload"."enum_pages_b_columns_layout";
  DROP TYPE "payload"."enum_pages_b_columns_bg_color";
  DROP TYPE "payload"."enum_pages_b_columns_style_space_above";
  DROP TYPE "payload"."enum_pages_b_columns_style_space_below";
  DROP TYPE "payload"."enum_pages_b_columns_style_hide_on";
  DROP TYPE "payload"."enum_pages_page_style";
  DROP TYPE "payload"."enum_pages_schema_type";
  DROP TYPE "payload"."enum_pages_block_context";
  DROP TYPE "payload"."enum___pages_v_b_hero_v_hero_type";
  DROP TYPE "payload"."enum___pages_v_b_hero_v_hero_style";
  DROP TYPE "payload"."enum___pages_v_b_hero_v_cta_type";
  DROP TYPE "payload"."enum___pages_v_b_hero_v_style_space_above";
  DROP TYPE "payload"."enum___pages_v_b_hero_v_style_space_below";
  DROP TYPE "payload"."enum___pages_v_b_hero_v_style_hide_on";
  DROP TYPE "payload"."enum___pages_v_b_article_v_groups_bg_color";
  DROP TYPE "payload"."enum___pages_v_b_article_v_groups_padding";
  DROP TYPE "payload"."enum___pages_v_b_article_v_related_mode";
  DROP TYPE "payload"."enum___pages_v_b_article_v_related_card_layout";
  DROP TYPE "payload"."enum___pages_v_b_article_v_style_space_above";
  DROP TYPE "payload"."enum___pages_v_b_article_v_style_space_below";
  DROP TYPE "payload"."enum___pages_v_b_article_v_style_hide_on";
  DROP TYPE "payload"."enum___pages_v_b_hub_v_lists_layout";
  DROP TYPE "payload"."enum___pages_v_b_hub_v_style_space_above";
  DROP TYPE "payload"."enum___pages_v_b_hub_v_style_space_below";
  DROP TYPE "payload"."enum___pages_v_b_hub_v_style_hide_on";
  DROP TYPE "payload"."enum___pages_v_b_archive_v_only_template";
  DROP TYPE "payload"."enum___pages_v_b_archive_v_style_space_above";
  DROP TYPE "payload"."enum___pages_v_b_archive_v_style_space_below";
  DROP TYPE "payload"."enum___pages_v_b_archive_v_style_hide_on";
  DROP TYPE "payload"."enum___pages_v_b_legal_v_style_space_above";
  DROP TYPE "payload"."enum___pages_v_b_legal_v_style_space_below";
  DROP TYPE "payload"."enum___pages_v_b_legal_v_style_hide_on";
  DROP TYPE "payload"."enum____pages_v_b_columns_v_b_col_items_v_headline_size";
  DROP TYPE "payload"."enum____pages_v_b_columns_v_b_col_items_v_text_align";
  DROP TYPE "payload"."enum___pages_v_b_columns_v_type";
  DROP TYPE "payload"."enum___pages_v_b_columns_v_layout";
  DROP TYPE "payload"."enum___pages_v_b_columns_v_bg_color";
  DROP TYPE "payload"."enum___pages_v_b_columns_v_style_space_above";
  DROP TYPE "payload"."enum___pages_v_b_columns_v_style_space_below";
  DROP TYPE "payload"."enum___pages_v_b_columns_v_style_hide_on";
  DROP TYPE "payload"."enum__pages_v_version_page_style";
  DROP TYPE "payload"."enum__pages_v_version_schema_type";
  DROP TYPE "payload"."enum__pages_v_version_block_context";`);
}
