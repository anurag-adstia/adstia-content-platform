import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres';

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "payload"."enum_pages_blocks_button_button_url_type" AS ENUM('reference', 'custom');
  CREATE TYPE "payload"."enum_pages_blocks_button_variant" AS ENUM('primary', 'secondary');
  CREATE TYPE "payload"."enum_pages_blocks_button_button_width" AS ENUM('auto', 'full', 'cta');
  CREATE TYPE "payload"."enum_pages_breadcrumbs_items_link_type" AS ENUM('reference', 'custom');
  CREATE TYPE "payload"."enum_pages_b_logos_vertical" AS ENUM('auto', 'home', 'life', 'health', 'pet', 'renters', 'medicare');
  CREATE TYPE "payload"."enum_pages_b_page_sec_bg_color" AS ENUM('dark', 'medium', 'light');
  CREATE TYPE "payload"."enum_pages_b_page_sec_padding" AS ENUM('none', 'small', 'medium', 'large', 'regular');
  CREATE TYPE "payload"."enum_about_secs_items_headline_size" AS ENUM('headingXL', 'headingMD');
  CREATE TYPE "payload"."enum_about_secs_items_text_align" AS ENUM('left', 'center', 'right');
  CREATE TYPE "payload"."enum_about_secs_type" AS ENUM('row', 'col');
  CREATE TYPE "payload"."enum_about_secs_layout" AS ENUM('1', '2');
  CREATE TYPE "payload"."enum_about_secs_bg_color" AS ENUM('dark', 'medium', 'light');
  CREATE TYPE "payload"."enum_pages_article_listing_layout" AS ENUM('featured', 'grid', 'list');
  CREATE TYPE "payload"."enum_pages_b_detailed_card_carrier_config_vertical" AS ENUM('auto', 'home', 'life', 'health', 'pet', 'renters', 'medicare');
  CREATE TYPE "payload"."enum_pages_b_small_card_carrier_name_vertical" AS ENUM('auto', 'home', 'life', 'health', 'pet', 'renters', 'medicare');
  CREATE TYPE "payload"."enum_pages_b_small_card_button_u_r_l_type" AS ENUM('reference', 'custom');
  CREATE TYPE "payload"."enum_pages_b_comparison_card_comparsion_items_vertical" AS ENUM('auto', 'home', 'life', 'health', 'pet', 'renters', 'medicare');
  CREATE TYPE "payload"."enum_pages_b_map_card_carrier_config_vertical" AS ENUM('auto', 'home', 'life', 'health', 'pet', 'renters', 'medicare');
  CREATE TYPE "payload"."enum_pages_b_reviews_card_carrier_config_vertical" AS ENUM('auto', 'home', 'life', 'health', 'pet', 'renters', 'medicare');
  CREATE TYPE "payload"."enum_pages_b_short_card_carrier_config_vertical" AS ENUM('auto', 'home', 'life', 'health', 'pet', 'renters', 'medicare');
  CREATE TYPE "payload"."enum_pages_content_sections_bg_color" AS ENUM('dark', 'medium', 'light');
  CREATE TYPE "payload"."enum_pages_content_sections_padding" AS ENUM('none', 'small', 'medium', 'large', 'regular');
  CREATE TYPE "payload"."enum_pages_template" AS ENUM('home', 'about', 'blog', 'archive', 'insurance', 'carrier', 'legal');
  CREATE TYPE "payload"."enum_pages_source" AS ENUM('manual', 'ai', 'template', 'migration');
  CREATE TYPE "payload"."enum_pages_hero_section_hero_type" AS ENUM('hero-1', 'hero-2', 'hero-3', 'hero-4');
  CREATE TYPE "payload"."enum_pages_hero_section_hero_style" AS ENUM('dark', 'light');
  CREATE TYPE "payload"."enum_pages_hero_section_cta_type" AS ENUM('zipform', 'link', 'none');
  CREATE TYPE "payload"."enum_pages_breadcrumbs_position" AS ENUM('hero', 'footer', 'both');
  CREATE TYPE "payload"."enum_pages_product_type" AS ENUM('car', 'pet', 'home', 'health', 'renters', 'life', 'medicare');
  CREATE TYPE "payload"."enum_pages_layout" AS ENUM('fixed-width');
  CREATE TYPE "payload"."enum_pages_related_mode" AS ENUM('auto', 'manual');
  CREATE TYPE "payload"."enum_pages_related_card_layout" AS ENUM('list', 'grid');
  CREATE TYPE "payload"."enum_pages_status" AS ENUM('draft', 'published');
  CREATE TYPE "payload"."enum__pages_v_blocks_button_button_url_type" AS ENUM('reference', 'custom');
  CREATE TYPE "payload"."enum__pages_v_blocks_button_variant" AS ENUM('primary', 'secondary');
  CREATE TYPE "payload"."enum__pages_v_blocks_button_button_width" AS ENUM('auto', 'full', 'cta');
  CREATE TYPE "payload"."enum__pages_v_version_breadcrumbs_items_link_type" AS ENUM('reference', 'custom');
  CREATE TYPE "payload"."enum___pages_v_b_logos_v_vertical" AS ENUM('auto', 'home', 'life', 'health', 'pet', 'renters', 'medicare');
  CREATE TYPE "payload"."enum___pages_v_b_page_sec_v_bg_color" AS ENUM('dark', 'medium', 'light');
  CREATE TYPE "payload"."enum___pages_v_b_page_sec_v_padding" AS ENUM('none', 'small', 'medium', 'large', 'regular');
  CREATE TYPE "payload"."enum__about_secs_items_v_headline_size" AS ENUM('headingXL', 'headingMD');
  CREATE TYPE "payload"."enum__about_secs_items_v_text_align" AS ENUM('left', 'center', 'right');
  CREATE TYPE "payload"."enum__about_secs_v_type" AS ENUM('row', 'col');
  CREATE TYPE "payload"."enum__about_secs_v_layout" AS ENUM('1', '2');
  CREATE TYPE "payload"."enum__about_secs_v_bg_color" AS ENUM('dark', 'medium', 'light');
  CREATE TYPE "payload"."enum__pages_v_version_article_listing_layout" AS ENUM('featured', 'grid', 'list');
  CREATE TYPE "payload"."enum___pages_v_b_detailed_card_v_carrier_config_vertical" AS ENUM('auto', 'home', 'life', 'health', 'pet', 'renters', 'medicare');
  CREATE TYPE "payload"."enum___pages_v_b_small_card_v_carrier_name_vertical" AS ENUM('auto', 'home', 'life', 'health', 'pet', 'renters', 'medicare');
  CREATE TYPE "payload"."enum___pages_v_b_small_card_v_button_u_r_l_type" AS ENUM('reference', 'custom');
  CREATE TYPE "payload"."enum___pages_v_b_comparison_card_v_comparsion_items_vertical" AS ENUM('auto', 'home', 'life', 'health', 'pet', 'renters', 'medicare');
  CREATE TYPE "payload"."enum___pages_v_b_map_card_v_carrier_config_vertical" AS ENUM('auto', 'home', 'life', 'health', 'pet', 'renters', 'medicare');
  CREATE TYPE "payload"."enum___pages_v_b_reviews_card_v_carrier_config_vertical" AS ENUM('auto', 'home', 'life', 'health', 'pet', 'renters', 'medicare');
  CREATE TYPE "payload"."enum___pages_v_b_short_card_v_carrier_config_vertical" AS ENUM('auto', 'home', 'life', 'health', 'pet', 'renters', 'medicare');
  CREATE TYPE "payload"."enum__pages_v_version_content_sections_bg_color" AS ENUM('dark', 'medium', 'light');
  CREATE TYPE "payload"."enum__pages_v_version_content_sections_padding" AS ENUM('none', 'small', 'medium', 'large', 'regular');
  CREATE TYPE "payload"."enum__pages_v_version_template" AS ENUM('home', 'about', 'blog', 'archive', 'insurance', 'carrier', 'legal');
  CREATE TYPE "payload"."enum__pages_v_version_source" AS ENUM('manual', 'ai', 'template', 'migration');
  CREATE TYPE "payload"."enum__pages_v_version_hero_section_hero_type" AS ENUM('hero-1', 'hero-2', 'hero-3', 'hero-4');
  CREATE TYPE "payload"."enum__pages_v_version_hero_section_hero_style" AS ENUM('dark', 'light');
  CREATE TYPE "payload"."enum__pages_v_version_hero_section_cta_type" AS ENUM('zipform', 'link', 'none');
  CREATE TYPE "payload"."enum__pages_v_version_breadcrumbs_position" AS ENUM('hero', 'footer', 'both');
  CREATE TYPE "payload"."enum__pages_v_version_product_type" AS ENUM('car', 'pet', 'home', 'health', 'renters', 'life', 'medicare');
  CREATE TYPE "payload"."enum__pages_v_version_layout" AS ENUM('fixed-width');
  CREATE TYPE "payload"."enum__pages_v_version_related_mode" AS ENUM('auto', 'manual');
  CREATE TYPE "payload"."enum__pages_v_version_related_card_layout" AS ENUM('list', 'grid');
  CREATE TYPE "payload"."enum__pages_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "payload"."enum_authors_source" AS ENUM('manual', 'ai', 'template', 'migration');
  CREATE TYPE "payload"."enum_authors_linked_in_u_r_l_type" AS ENUM('reference', 'custom');
  CREATE TYPE "payload"."enum_authors_twitter_u_r_l_type" AS ENUM('reference', 'custom');
  CREATE TYPE "payload"."enum_authors_related_article_layout" AS ENUM('list', 'grid');
  CREATE TYPE "payload"."enum_authors_status" AS ENUM('draft', 'published');
  CREATE TYPE "payload"."enum__authors_v_version_source" AS ENUM('manual', 'ai', 'template', 'migration');
  CREATE TYPE "payload"."enum__authors_v_version_linked_in_u_r_l_type" AS ENUM('reference', 'custom');
  CREATE TYPE "payload"."enum__authors_v_version_twitter_u_r_l_type" AS ENUM('reference', 'custom');
  CREATE TYPE "payload"."enum__authors_v_version_related_article_layout" AS ENUM('list', 'grid');
  CREATE TYPE "payload"."enum__authors_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "payload"."enum_nav_mega_cols_links_link_type" AS ENUM('reference', 'custom');
  CREATE TYPE "payload"."enum_nav_mega_promo_cta_link_type" AS ENUM('reference', 'custom');
  CREATE TYPE "payload"."enum_nav_menu_link_type" AS ENUM('reference', 'custom');
  CREATE TYPE "payload"."enum_nav_footer_cols_links_link_type" AS ENUM('reference', 'custom');
  CREATE TYPE "payload"."enum_nav_footer_legal_link_type" AS ENUM('reference', 'custom');
  CREATE TYPE "payload"."enum_site_settings_status" AS ENUM('draft', 'published');
  CREATE TYPE "payload"."enum__nav_mega_cols_links_v_link_type" AS ENUM('reference', 'custom');
  CREATE TYPE "payload"."enum__nav_mega_promo_v_cta_link_type" AS ENUM('reference', 'custom');
  CREATE TYPE "payload"."enum__nav_menu_v_link_type" AS ENUM('reference', 'custom');
  CREATE TYPE "payload"."enum__nav_footer_cols_links_v_link_type" AS ENUM('reference', 'custom');
  CREATE TYPE "payload"."enum__nav_footer_legal_v_link_type" AS ENUM('reference', 'custom');
  CREATE TYPE "payload"."enum__site_settings_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "payload"."enum_redirects_type" AS ENUM('301', '302');
  CREATE TYPE "payload"."enum_redirects_source" AS ENUM('manual', 'auto', 'migration');
  CREATE TYPE "payload"."enum_sites_status" AS ENUM('active', 'inactive');
  CREATE TYPE "payload"."enum_users_sites_role" AS ENUM('site-admin', 'editor', 'reviewer');
  CREATE TYPE "payload"."enum_users_role" AS ENUM('super-admin', 'member');
  CREATE TABLE "payload"."pages_hero_section_form" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"button_text" varchar,
  	"pass_query_string" boolean
  );
  
  CREATE TABLE "payload"."pages_blocks_button" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"button_text" varchar,
  	"button_url_type" "payload"."enum_pages_blocks_button_button_url_type" DEFAULT 'reference',
  	"button_url_new_tab" boolean,
  	"button_url_url" varchar,
  	"button_url_anchor" varchar,
  	"variant" "payload"."enum_pages_blocks_button_variant",
  	"button_width" "payload"."enum_pages_blocks_button_button_width",
  	"block_name" varchar
  );
  
  CREATE TABLE "payload"."pages_hero_section_hero_highlights" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"icon_id" integer,
  	"text" varchar
  );
  
  CREATE TABLE "payload"."pages_breadcrumbs_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"link_type" "payload"."enum_pages_breadcrumbs_items_link_type" DEFAULT 'reference',
  	"link_new_tab" boolean,
  	"link_url" varchar,
  	"link_anchor" varchar
  );
  
  CREATE TABLE "payload"."pages_b_home_hero" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"subheading" varchar,
  	"image_id" integer,
  	"block_name" varchar
  );
  
  CREATE TABLE "payload"."pages_b_logos_logo_carousel_item" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"image_id" integer
  );
  
  CREATE TABLE "payload"."pages_b_logos" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"vertical" "payload"."enum_pages_b_logos_vertical",
  	"block_name" varchar
  );
  
  CREATE TABLE "payload"."pages_blocks_tabs_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"content" jsonb
  );
  
  CREATE TABLE "payload"."pages_blocks_tabs" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"default_tab" numeric,
  	"block_name" varchar
  );
  
  CREATE TABLE "payload"."pages_b_page_sec" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"bg_color" "payload"."enum_pages_b_page_sec_bg_color",
  	"padding" "payload"."enum_pages_b_page_sec_padding",
  	"paragraph" jsonb,
  	"block_name" varchar
  );
  
  CREATE TABLE "payload"."about_secs_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"headline" varchar,
  	"headline_size" "payload"."enum_about_secs_items_headline_size",
  	"text_align" "payload"."enum_about_secs_items_text_align",
  	"subheadline" jsonb,
  	"paragraph" jsonb,
  	"image_id" integer
  );
  
  CREATE TABLE "payload"."about_secs" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"type" "payload"."enum_about_secs_type",
  	"layout" "payload"."enum_about_secs_layout",
  	"bg_color" "payload"."enum_about_secs_bg_color"
  );
  
  CREATE TABLE "payload"."pages_article_listing" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"tag" varchar,
  	"layout" "payload"."enum_pages_article_listing_layout"
  );
  
  CREATE TABLE "payload"."pages_b_content_sec" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"anchor" varchar,
  	"include_table_content" boolean,
  	"content" jsonb,
  	"block_name" varchar
  );
  
  CREATE TABLE "payload"."pages_b_detailed_card_best_for_tags" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"item" varchar
  );
  
  CREATE TABLE "payload"."pages_b_pros_cons_pros" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"item" varchar
  );
  
  CREATE TABLE "payload"."pages_b_pros_cons_cons" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"item" varchar
  );
  
  CREATE TABLE "payload"."pages_b_pros_cons" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"pros_title" varchar DEFAULT 'Pros',
  	"cons_title" varchar DEFAULT 'Cons',
  	"block_name" varchar
  );
  
  CREATE TABLE "payload"."pages_b_detailed_card" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"carrier_config_carrier" varchar,
  	"carrier_config_vertical" "payload"."enum_pages_b_detailed_card_carrier_config_vertical",
  	"carrier_logo_id" integer,
  	"card_expanded" boolean,
  	"editorial_overview" jsonb,
  	"block_name" varchar
  );
  
  CREATE TABLE "payload"."pages_b_small_card" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"carrier_name_carrier" varchar,
  	"carrier_name_vertical" "payload"."enum_pages_b_small_card_carrier_name_vertical",
  	"logo_id" integer,
  	"description" jsonb,
  	"button_text" varchar,
  	"button_u_r_l_type" "payload"."enum_pages_b_small_card_button_u_r_l_type" DEFAULT 'reference',
  	"button_u_r_l_new_tab" boolean,
  	"button_u_r_l_url" varchar,
  	"button_u_r_l_anchor" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "payload"."pages_b_comparison_card" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"comparsion_items_vertical" "payload"."enum_pages_b_comparison_card_comparsion_items_vertical",
  	"block_name" varchar
  );
  
  CREATE TABLE "payload"."pages_b_map_card" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"carrier_config_carrier" varchar,
  	"carrier_config_vertical" "payload"."enum_pages_b_map_card_carrier_config_vertical",
  	"block_name" varchar
  );
  
  CREATE TABLE "payload"."pages_b_reviews_card" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"carrier_config_carrier" varchar,
  	"carrier_config_vertical" "payload"."enum_pages_b_reviews_card_carrier_config_vertical",
  	"block_name" varchar
  );
  
  CREATE TABLE "payload"."pages_b_short_card" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"carrier_config_carrier" varchar,
  	"carrier_config_vertical" "payload"."enum_pages_b_short_card_carrier_config_vertical",
  	"carrier_logo_id" integer,
  	"description" jsonb,
  	"block_name" varchar
  );
  
  CREATE TABLE "payload"."pages_b_small_card_grid" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"block_name" varchar
  );
  
  CREATE TABLE "payload"."pages_b_carrier_cards" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"headline" varchar,
  	"description" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "payload"."pages_blocks_sources" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"title" varchar DEFAULT 'Sources',
  	"hide_author" boolean,
  	"content" jsonb,
  	"block_name" varchar
  );
  
  CREATE TABLE "payload"."pages_content_sections" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"bg_color" "payload"."enum_pages_content_sections_bg_color",
  	"padding" "payload"."enum_pages_content_sections_padding"
  );
  
  CREATE TABLE "payload"."pages_tags" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"item" varchar
  );
  
  CREATE TABLE "payload"."pages" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"site_id" integer,
  	"name" varchar,
  	"template" "payload"."enum_pages_template" DEFAULT 'insurance',
  	"folder_id" integer,
  	"slug" varchar,
  	"path" varchar,
  	"source" "payload"."enum_pages_source" DEFAULT 'manual',
  	"hero_section_hero_type" "payload"."enum_pages_hero_section_hero_type",
  	"hero_section_hero_style" "payload"."enum_pages_hero_section_hero_style",
  	"hero_section_cta_type" "payload"."enum_pages_hero_section_cta_type",
  	"hero_section_heading" varchar,
  	"hero_section_subheading" varchar,
  	"hero_section_image_id" integer,
  	"hero_section_disclaimer" jsonb,
  	"hero_section_hero_author" boolean,
  	"hero_section_hero_breadcrumb" boolean,
  	"hero_section_hero_disclaimer" boolean,
  	"hero_section_hero_publish" boolean,
  	"breadcrumbs_disabled" boolean,
  	"breadcrumbs_position" "payload"."enum_pages_breadcrumbs_position",
  	"tag_archive_title" varchar,
  	"tag_archive_intro" varchar,
  	"tag_archive_tag" varchar,
  	"tag_archive_limit" numeric,
  	"title" varchar,
  	"subtitle" varchar,
  	"effective_date" timestamp(3) with time zone,
  	"last_updated" timestamp(3) with time zone,
  	"content" jsonb,
  	"widget_content_carrier_description" jsonb,
  	"widget_content_editorial_review" jsonb,
  	"widget_content_how_driver_feel_content" varchar,
  	"widget_content_tags" varchar,
  	"product_type" "payload"."enum_pages_product_type",
  	"layout" "payload"."enum_pages_layout" DEFAULT 'fixed-width',
  	"state_page" boolean,
  	"state_list" varchar,
  	"last_editorial_update" timestamp(3) with time zone,
  	"disable_last_updated" boolean,
  	"show_last_updated_below_hero" boolean,
  	"related_mode" "payload"."enum_pages_related_mode" DEFAULT 'auto',
  	"related_card_layout" "payload"."enum_pages_related_card_layout",
  	"meta_title" varchar,
  	"meta_description" varchar,
  	"seo_image_id" integer,
  	"prevent_index" boolean,
  	"first_published_at" timestamp(3) with time zone,
  	"published_at" timestamp(3) with time zone,
  	"legacy_id" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "payload"."enum_pages_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "payload"."pages_texts" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"text" varchar
  );
  
  CREATE TABLE "payload"."pages_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"pages_id" integer,
  	"authors_id" integer
  );
  
  CREATE TABLE "payload"."_pages_v_version_hero_section_form" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"button_text" varchar,
  	"pass_query_string" boolean,
  	"_uuid" varchar
  );
  
  CREATE TABLE "payload"."_pages_v_blocks_button" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"button_text" varchar,
  	"button_url_type" "payload"."enum__pages_v_blocks_button_button_url_type" DEFAULT 'reference',
  	"button_url_new_tab" boolean,
  	"button_url_url" varchar,
  	"button_url_anchor" varchar,
  	"variant" "payload"."enum__pages_v_blocks_button_variant",
  	"button_width" "payload"."enum__pages_v_blocks_button_button_width",
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "payload"."_pages_v_version_hero_section_hero_highlights" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"icon_id" integer,
  	"text" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "payload"."_pages_v_version_breadcrumbs_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"link_type" "payload"."enum__pages_v_version_breadcrumbs_items_link_type" DEFAULT 'reference',
  	"link_new_tab" boolean,
  	"link_url" varchar,
  	"link_anchor" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "payload"."__pages_v_b_home_hero_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"subheading" varchar,
  	"image_id" integer,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "payload"."__pages_v_b_logos_v_logo_carousel_item" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"image_id" integer,
  	"_uuid" varchar
  );
  
  CREATE TABLE "payload"."__pages_v_b_logos_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"vertical" "payload"."enum___pages_v_b_logos_v_vertical",
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "payload"."_pages_v_blocks_tabs_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"content" jsonb,
  	"_uuid" varchar
  );
  
  CREATE TABLE "payload"."_pages_v_blocks_tabs" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"default_tab" numeric,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "payload"."__pages_v_b_page_sec_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"bg_color" "payload"."enum___pages_v_b_page_sec_v_bg_color",
  	"padding" "payload"."enum___pages_v_b_page_sec_v_padding",
  	"paragraph" jsonb,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "payload"."_about_secs_items_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"headline" varchar,
  	"headline_size" "payload"."enum__about_secs_items_v_headline_size",
  	"text_align" "payload"."enum__about_secs_items_v_text_align",
  	"subheadline" jsonb,
  	"paragraph" jsonb,
  	"image_id" integer,
  	"_uuid" varchar
  );
  
  CREATE TABLE "payload"."_about_secs_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"type" "payload"."enum__about_secs_v_type",
  	"layout" "payload"."enum__about_secs_v_layout",
  	"bg_color" "payload"."enum__about_secs_v_bg_color",
  	"_uuid" varchar
  );
  
  CREATE TABLE "payload"."_pages_v_version_article_listing" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"tag" varchar,
  	"layout" "payload"."enum__pages_v_version_article_listing_layout",
  	"_uuid" varchar
  );
  
  CREATE TABLE "payload"."__pages_v_b_content_sec_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"anchor" varchar,
  	"include_table_content" boolean,
  	"content" jsonb,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "payload"."__pages_v_b_detailed_card_v_best_for_tags" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"item" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "payload"."__pages_v_b_pros_cons_v_pros" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"item" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "payload"."__pages_v_b_pros_cons_v_cons" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"item" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "payload"."__pages_v_b_pros_cons_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"pros_title" varchar DEFAULT 'Pros',
  	"cons_title" varchar DEFAULT 'Cons',
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "payload"."__pages_v_b_detailed_card_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"carrier_config_carrier" varchar,
  	"carrier_config_vertical" "payload"."enum___pages_v_b_detailed_card_v_carrier_config_vertical",
  	"carrier_logo_id" integer,
  	"card_expanded" boolean,
  	"editorial_overview" jsonb,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "payload"."__pages_v_b_small_card_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"carrier_name_carrier" varchar,
  	"carrier_name_vertical" "payload"."enum___pages_v_b_small_card_v_carrier_name_vertical",
  	"logo_id" integer,
  	"description" jsonb,
  	"button_text" varchar,
  	"button_u_r_l_type" "payload"."enum___pages_v_b_small_card_v_button_u_r_l_type" DEFAULT 'reference',
  	"button_u_r_l_new_tab" boolean,
  	"button_u_r_l_url" varchar,
  	"button_u_r_l_anchor" varchar,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "payload"."__pages_v_b_comparison_card_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"comparsion_items_vertical" "payload"."enum___pages_v_b_comparison_card_v_comparsion_items_vertical",
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "payload"."__pages_v_b_map_card_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"carrier_config_carrier" varchar,
  	"carrier_config_vertical" "payload"."enum___pages_v_b_map_card_v_carrier_config_vertical",
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "payload"."__pages_v_b_reviews_card_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"carrier_config_carrier" varchar,
  	"carrier_config_vertical" "payload"."enum___pages_v_b_reviews_card_v_carrier_config_vertical",
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "payload"."__pages_v_b_short_card_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"carrier_config_carrier" varchar,
  	"carrier_config_vertical" "payload"."enum___pages_v_b_short_card_v_carrier_config_vertical",
  	"carrier_logo_id" integer,
  	"description" jsonb,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "payload"."__pages_v_b_small_card_grid_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "payload"."__pages_v_b_carrier_cards_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"headline" varchar,
  	"description" varchar,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "payload"."_pages_v_blocks_sources" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar DEFAULT 'Sources',
  	"hide_author" boolean,
  	"content" jsonb,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "payload"."_pages_v_version_content_sections" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"bg_color" "payload"."enum__pages_v_version_content_sections_bg_color",
  	"padding" "payload"."enum__pages_v_version_content_sections_padding",
  	"_uuid" varchar
  );
  
  CREATE TABLE "payload"."_pages_v_version_tags" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"item" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "payload"."_pages_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_site_id" integer,
  	"version_name" varchar,
  	"version_template" "payload"."enum__pages_v_version_template" DEFAULT 'insurance',
  	"version_folder_id" integer,
  	"version_slug" varchar,
  	"version_path" varchar,
  	"version_source" "payload"."enum__pages_v_version_source" DEFAULT 'manual',
  	"version_hero_section_hero_type" "payload"."enum__pages_v_version_hero_section_hero_type",
  	"version_hero_section_hero_style" "payload"."enum__pages_v_version_hero_section_hero_style",
  	"version_hero_section_cta_type" "payload"."enum__pages_v_version_hero_section_cta_type",
  	"version_hero_section_heading" varchar,
  	"version_hero_section_subheading" varchar,
  	"version_hero_section_image_id" integer,
  	"version_hero_section_disclaimer" jsonb,
  	"version_hero_section_hero_author" boolean,
  	"version_hero_section_hero_breadcrumb" boolean,
  	"version_hero_section_hero_disclaimer" boolean,
  	"version_hero_section_hero_publish" boolean,
  	"version_breadcrumbs_disabled" boolean,
  	"version_breadcrumbs_position" "payload"."enum__pages_v_version_breadcrumbs_position",
  	"version_tag_archive_title" varchar,
  	"version_tag_archive_intro" varchar,
  	"version_tag_archive_tag" varchar,
  	"version_tag_archive_limit" numeric,
  	"version_title" varchar,
  	"version_subtitle" varchar,
  	"version_effective_date" timestamp(3) with time zone,
  	"version_last_updated" timestamp(3) with time zone,
  	"version_content" jsonb,
  	"version_widget_content_carrier_description" jsonb,
  	"version_widget_content_editorial_review" jsonb,
  	"version_widget_content_how_driver_feel_content" varchar,
  	"version_widget_content_tags" varchar,
  	"version_product_type" "payload"."enum__pages_v_version_product_type",
  	"version_layout" "payload"."enum__pages_v_version_layout" DEFAULT 'fixed-width',
  	"version_state_page" boolean,
  	"version_state_list" varchar,
  	"version_last_editorial_update" timestamp(3) with time zone,
  	"version_disable_last_updated" boolean,
  	"version_show_last_updated_below_hero" boolean,
  	"version_related_mode" "payload"."enum__pages_v_version_related_mode" DEFAULT 'auto',
  	"version_related_card_layout" "payload"."enum__pages_v_version_related_card_layout",
  	"version_meta_title" varchar,
  	"version_meta_description" varchar,
  	"version_seo_image_id" integer,
  	"version_prevent_index" boolean,
  	"version_first_published_at" timestamp(3) with time zone,
  	"version_published_at" timestamp(3) with time zone,
  	"version_legacy_id" varchar,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "payload"."enum__pages_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean,
  	"autosave" boolean
  );
  
  CREATE TABLE "payload"."_pages_v_texts" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"text" varchar
  );
  
  CREATE TABLE "payload"."_pages_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"pages_id" integer,
  	"authors_id" integer
  );
  
  CREATE TABLE "payload"."folders" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"site_id" integer,
  	"name" varchar NOT NULL,
  	"slug" varchar,
  	"parent_id" integer,
  	"path" varchar,
  	"legacy_id" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload"."authors" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"site_id" integer,
  	"name" varchar,
  	"slug" varchar,
  	"path" varchar,
  	"source" "payload"."enum_authors_source" DEFAULT 'manual',
  	"job_title" varchar,
  	"profile_image_id" integer,
  	"short_bio" jsonb,
  	"full_bio" jsonb,
  	"credentials" jsonb,
  	"expertise" jsonb,
  	"linked_in_u_r_l_type" "payload"."enum_authors_linked_in_u_r_l_type" DEFAULT 'reference',
  	"linked_in_u_r_l_new_tab" boolean,
  	"linked_in_u_r_l_url" varchar,
  	"linked_in_u_r_l_anchor" varchar,
  	"twitter_u_r_l_type" "payload"."enum_authors_twitter_u_r_l_type" DEFAULT 'reference',
  	"twitter_u_r_l_new_tab" boolean,
  	"twitter_u_r_l_url" varchar,
  	"twitter_u_r_l_anchor" varchar,
  	"related_article_layout" "payload"."enum_authors_related_article_layout" DEFAULT 'list',
  	"meta_title" varchar,
  	"meta_description" varchar,
  	"seo_image_id" integer,
  	"prevent_index" boolean,
  	"first_published_at" timestamp(3) with time zone,
  	"published_at" timestamp(3) with time zone,
  	"legacy_id" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "payload"."enum_authors_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "payload"."authors_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"pages_id" integer,
  	"authors_id" integer
  );
  
  CREATE TABLE "payload"."_authors_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_site_id" integer,
  	"version_name" varchar,
  	"version_slug" varchar,
  	"version_path" varchar,
  	"version_source" "payload"."enum__authors_v_version_source" DEFAULT 'manual',
  	"version_job_title" varchar,
  	"version_profile_image_id" integer,
  	"version_short_bio" jsonb,
  	"version_full_bio" jsonb,
  	"version_credentials" jsonb,
  	"version_expertise" jsonb,
  	"version_linked_in_u_r_l_type" "payload"."enum__authors_v_version_linked_in_u_r_l_type" DEFAULT 'reference',
  	"version_linked_in_u_r_l_new_tab" boolean,
  	"version_linked_in_u_r_l_url" varchar,
  	"version_linked_in_u_r_l_anchor" varchar,
  	"version_twitter_u_r_l_type" "payload"."enum__authors_v_version_twitter_u_r_l_type" DEFAULT 'reference',
  	"version_twitter_u_r_l_new_tab" boolean,
  	"version_twitter_u_r_l_url" varchar,
  	"version_twitter_u_r_l_anchor" varchar,
  	"version_related_article_layout" "payload"."enum__authors_v_version_related_article_layout" DEFAULT 'list',
  	"version_meta_title" varchar,
  	"version_meta_description" varchar,
  	"version_seo_image_id" integer,
  	"version_prevent_index" boolean,
  	"version_first_published_at" timestamp(3) with time zone,
  	"version_published_at" timestamp(3) with time zone,
  	"version_legacy_id" varchar,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "payload"."enum__authors_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean,
  	"autosave" boolean
  );
  
  CREATE TABLE "payload"."_authors_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"pages_id" integer,
  	"authors_id" integer
  );
  
  CREATE TABLE "payload"."media" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"site_id" integer,
  	"alt" varchar,
  	"title" varchar,
  	"legacy_id" varchar,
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
  
  CREATE TABLE "payload"."nav_mega_cols_links" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"link_type" "payload"."enum_nav_mega_cols_links_link_type" DEFAULT 'reference',
  	"link_new_tab" boolean,
  	"link_url" varchar,
  	"link_anchor" varchar
  );
  
  CREATE TABLE "payload"."nav_mega_cols" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"heading" varchar
  );
  
  CREATE TABLE "payload"."nav_mega_promo" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"description" varchar,
  	"image_id" integer,
  	"cta_text" varchar,
  	"cta_link_type" "payload"."enum_nav_mega_promo_cta_link_type" DEFAULT 'reference',
  	"cta_link_new_tab" boolean,
  	"cta_link_url" varchar,
  	"cta_link_anchor" varchar
  );
  
  CREATE TABLE "payload"."nav_mega" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "payload"."nav_menu" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"link_type" "payload"."enum_nav_menu_link_type" DEFAULT 'reference',
  	"link_new_tab" boolean,
  	"link_url" varchar,
  	"link_anchor" varchar
  );
  
  CREATE TABLE "payload"."nav_footer_cols_links" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"link_type" "payload"."enum_nav_footer_cols_links_link_type" DEFAULT 'reference',
  	"link_new_tab" boolean,
  	"link_url" varchar,
  	"link_anchor" varchar
  );
  
  CREATE TABLE "payload"."nav_footer_cols" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"heading" varchar
  );
  
  CREATE TABLE "payload"."nav_footer_legal" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"link_type" "payload"."enum_nav_footer_legal_link_type" DEFAULT 'reference',
  	"link_new_tab" boolean,
  	"link_url" varchar,
  	"link_anchor" varchar
  );
  
  CREATE TABLE "payload"."org_contacts" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"contact_type" varchar,
  	"telephone" varchar,
  	"contact_option" varchar,
  	"area_served" varchar,
  	"available_language" varchar,
  	"description" varchar
  );
  
  CREATE TABLE "payload"."org_founders" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"name" varchar,
  	"job_title" varchar
  );
  
  CREATE TABLE "payload"."org_same_as" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"item" varchar
  );
  
  CREATE TABLE "payload"."site_settings" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"site_id" integer,
  	"logo_id" integer,
  	"main_footer_logo_id" integer,
  	"main_footer_footer_disclaimer" jsonb,
  	"organization_name" varchar,
  	"organization_legal_name" varchar,
  	"organization_url" varchar,
  	"organization_description" varchar,
  	"organization_logo_id" integer,
  	"organization_founding_date" varchar,
  	"organization_street_address" varchar,
  	"organization_address_locality" varchar,
  	"organization_address_region" varchar,
  	"organization_postal_code" varchar,
  	"organization_address_country" varchar,
  	"tracking_gtm_container_id" varchar,
  	"tracking_clarity_project_id" varchar,
  	"tracking_jitsu_host" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "payload"."enum_site_settings_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "payload"."site_settings_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"pages_id" integer,
  	"authors_id" integer
  );
  
  CREATE TABLE "payload"."_nav_mega_cols_links_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"link_type" "payload"."enum__nav_mega_cols_links_v_link_type" DEFAULT 'reference',
  	"link_new_tab" boolean,
  	"link_url" varchar,
  	"link_anchor" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "payload"."_nav_mega_cols_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "payload"."_nav_mega_promo_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"description" varchar,
  	"image_id" integer,
  	"cta_text" varchar,
  	"cta_link_type" "payload"."enum__nav_mega_promo_v_cta_link_type" DEFAULT 'reference',
  	"cta_link_new_tab" boolean,
  	"cta_link_url" varchar,
  	"cta_link_anchor" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "payload"."_nav_mega_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_uuid" varchar
  );
  
  CREATE TABLE "payload"."_nav_menu_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"link_type" "payload"."enum__nav_menu_v_link_type" DEFAULT 'reference',
  	"link_new_tab" boolean,
  	"link_url" varchar,
  	"link_anchor" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "payload"."_nav_footer_cols_links_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"link_type" "payload"."enum__nav_footer_cols_links_v_link_type" DEFAULT 'reference',
  	"link_new_tab" boolean,
  	"link_url" varchar,
  	"link_anchor" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "payload"."_nav_footer_cols_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "payload"."_nav_footer_legal_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"link_type" "payload"."enum__nav_footer_legal_v_link_type" DEFAULT 'reference',
  	"link_new_tab" boolean,
  	"link_url" varchar,
  	"link_anchor" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "payload"."_org_contacts_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"contact_type" varchar,
  	"telephone" varchar,
  	"contact_option" varchar,
  	"area_served" varchar,
  	"available_language" varchar,
  	"description" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "payload"."_org_founders_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar,
  	"job_title" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "payload"."_org_same_as_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"item" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "payload"."_site_settings_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_site_id" integer,
  	"version_logo_id" integer,
  	"version_main_footer_logo_id" integer,
  	"version_main_footer_footer_disclaimer" jsonb,
  	"version_organization_name" varchar,
  	"version_organization_legal_name" varchar,
  	"version_organization_url" varchar,
  	"version_organization_description" varchar,
  	"version_organization_logo_id" integer,
  	"version_organization_founding_date" varchar,
  	"version_organization_street_address" varchar,
  	"version_organization_address_locality" varchar,
  	"version_organization_address_region" varchar,
  	"version_organization_postal_code" varchar,
  	"version_organization_address_country" varchar,
  	"version_tracking_gtm_container_id" varchar,
  	"version_tracking_clarity_project_id" varchar,
  	"version_tracking_jitsu_host" varchar,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "payload"."enum__site_settings_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean
  );
  
  CREATE TABLE "payload"."_site_settings_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"pages_id" integer,
  	"authors_id" integer
  );
  
  CREATE TABLE "payload"."redirects" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"site_id" integer,
  	"from" varchar NOT NULL,
  	"to" varchar NOT NULL,
  	"type" "payload"."enum_redirects_type" DEFAULT '301' NOT NULL,
  	"source" "payload"."enum_redirects_source" DEFAULT 'manual',
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload"."sites_domains" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"domain" varchar NOT NULL
  );
  
  CREATE TABLE "payload"."sites" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"slug" varchar NOT NULL,
  	"status" "payload"."enum_sites_status" DEFAULT 'active' NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload"."users_sites" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"site_id" integer NOT NULL,
  	"role" "payload"."enum_users_sites_role" DEFAULT 'editor' NOT NULL
  );
  
  ALTER TABLE "payload"."users" ADD COLUMN "role" "payload"."enum_users_role" DEFAULT 'member' NOT NULL;
  ALTER TABLE "payload"."payload_locked_documents_rels" ADD COLUMN "pages_id" integer;
  ALTER TABLE "payload"."payload_locked_documents_rels" ADD COLUMN "folders_id" integer;
  ALTER TABLE "payload"."payload_locked_documents_rels" ADD COLUMN "authors_id" integer;
  ALTER TABLE "payload"."payload_locked_documents_rels" ADD COLUMN "media_id" integer;
  ALTER TABLE "payload"."payload_locked_documents_rels" ADD COLUMN "site_settings_id" integer;
  ALTER TABLE "payload"."payload_locked_documents_rels" ADD COLUMN "redirects_id" integer;
  ALTER TABLE "payload"."payload_locked_documents_rels" ADD COLUMN "sites_id" integer;
  ALTER TABLE "payload"."pages_hero_section_form" ADD CONSTRAINT "pages_hero_section_form_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."pages_blocks_button" ADD CONSTRAINT "pages_blocks_button_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."pages_hero_section_hero_highlights" ADD CONSTRAINT "pages_hero_section_hero_highlights_icon_id_media_id_fk" FOREIGN KEY ("icon_id") REFERENCES "payload"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."pages_hero_section_hero_highlights" ADD CONSTRAINT "pages_hero_section_hero_highlights_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."pages_breadcrumbs_items" ADD CONSTRAINT "pages_breadcrumbs_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."pages_b_home_hero" ADD CONSTRAINT "pages_b_home_hero_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "payload"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."pages_b_home_hero" ADD CONSTRAINT "pages_b_home_hero_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."pages_b_logos_logo_carousel_item" ADD CONSTRAINT "pages_b_logos_logo_carousel_item_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "payload"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."pages_b_logos_logo_carousel_item" ADD CONSTRAINT "pages_b_logos_logo_carousel_item_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."pages_b_logos"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."pages_b_logos" ADD CONSTRAINT "pages_b_logos_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."pages_blocks_tabs_items" ADD CONSTRAINT "pages_blocks_tabs_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."pages_blocks_tabs"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."pages_blocks_tabs" ADD CONSTRAINT "pages_blocks_tabs_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."pages_b_page_sec" ADD CONSTRAINT "pages_b_page_sec_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."about_secs_items" ADD CONSTRAINT "about_secs_items_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "payload"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."about_secs_items" ADD CONSTRAINT "about_secs_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."about_secs"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."about_secs" ADD CONSTRAINT "about_secs_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."pages_article_listing" ADD CONSTRAINT "pages_article_listing_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."pages_b_content_sec" ADD CONSTRAINT "pages_b_content_sec_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."pages_b_detailed_card_best_for_tags" ADD CONSTRAINT "pages_b_detailed_card_best_for_tags_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."pages_b_detailed_card"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."pages_b_pros_cons_pros" ADD CONSTRAINT "pages_b_pros_cons_pros_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."pages_b_pros_cons"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."pages_b_pros_cons_cons" ADD CONSTRAINT "pages_b_pros_cons_cons_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."pages_b_pros_cons"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."pages_b_pros_cons" ADD CONSTRAINT "pages_b_pros_cons_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."pages_b_detailed_card" ADD CONSTRAINT "pages_b_detailed_card_carrier_logo_id_media_id_fk" FOREIGN KEY ("carrier_logo_id") REFERENCES "payload"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."pages_b_detailed_card" ADD CONSTRAINT "pages_b_detailed_card_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."pages_b_small_card" ADD CONSTRAINT "pages_b_small_card_logo_id_media_id_fk" FOREIGN KEY ("logo_id") REFERENCES "payload"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."pages_b_small_card" ADD CONSTRAINT "pages_b_small_card_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."pages_b_comparison_card" ADD CONSTRAINT "pages_b_comparison_card_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."pages_b_map_card" ADD CONSTRAINT "pages_b_map_card_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."pages_b_reviews_card" ADD CONSTRAINT "pages_b_reviews_card_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."pages_b_short_card" ADD CONSTRAINT "pages_b_short_card_carrier_logo_id_media_id_fk" FOREIGN KEY ("carrier_logo_id") REFERENCES "payload"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."pages_b_short_card" ADD CONSTRAINT "pages_b_short_card_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."pages_b_small_card_grid" ADD CONSTRAINT "pages_b_small_card_grid_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."pages_b_carrier_cards" ADD CONSTRAINT "pages_b_carrier_cards_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."pages_blocks_sources" ADD CONSTRAINT "pages_blocks_sources_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."pages_content_sections" ADD CONSTRAINT "pages_content_sections_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."pages_tags" ADD CONSTRAINT "pages_tags_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."pages" ADD CONSTRAINT "pages_site_id_sites_id_fk" FOREIGN KEY ("site_id") REFERENCES "payload"."sites"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."pages" ADD CONSTRAINT "pages_folder_id_folders_id_fk" FOREIGN KEY ("folder_id") REFERENCES "payload"."folders"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."pages" ADD CONSTRAINT "pages_hero_section_image_id_media_id_fk" FOREIGN KEY ("hero_section_image_id") REFERENCES "payload"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."pages" ADD CONSTRAINT "pages_seo_image_id_media_id_fk" FOREIGN KEY ("seo_image_id") REFERENCES "payload"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."pages_texts" ADD CONSTRAINT "pages_texts_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "payload"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."pages_rels" ADD CONSTRAINT "pages_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "payload"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."pages_rels" ADD CONSTRAINT "pages_rels_pages_fk" FOREIGN KEY ("pages_id") REFERENCES "payload"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."pages_rels" ADD CONSTRAINT "pages_rels_authors_fk" FOREIGN KEY ("authors_id") REFERENCES "payload"."authors"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."_pages_v_version_hero_section_form" ADD CONSTRAINT "_pages_v_version_hero_section_form_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."_pages_v_blocks_button" ADD CONSTRAINT "_pages_v_blocks_button_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."_pages_v_version_hero_section_hero_highlights" ADD CONSTRAINT "_pages_v_version_hero_section_hero_highlights_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."_pages_v_version_hero_section_hero_highlights" ADD CONSTRAINT "_pages_v_version_hero_section_hero_highlights_icon__7bce371b_fk" FOREIGN KEY ("icon_id") REFERENCES "payload"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."_pages_v_version_breadcrumbs_items" ADD CONSTRAINT "_pages_v_version_breadcrumbs_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."__pages_v_b_home_hero_v" ADD CONSTRAINT "__pages_v_b_home_hero_v_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "payload"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."__pages_v_b_home_hero_v" ADD CONSTRAINT "__pages_v_b_home_hero_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."__pages_v_b_logos_v_logo_carousel_item" ADD CONSTRAINT "__pages_v_b_logos_v_logo_carousel_item_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "payload"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."__pages_v_b_logos_v_logo_carousel_item" ADD CONSTRAINT "__pages_v_b_logos_v_logo_carousel_item_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."__pages_v_b_logos_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."__pages_v_b_logos_v" ADD CONSTRAINT "__pages_v_b_logos_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."_pages_v_blocks_tabs_items" ADD CONSTRAINT "_pages_v_blocks_tabs_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."_pages_v_blocks_tabs"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."_pages_v_blocks_tabs" ADD CONSTRAINT "_pages_v_blocks_tabs_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."__pages_v_b_page_sec_v" ADD CONSTRAINT "__pages_v_b_page_sec_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."_about_secs_items_v" ADD CONSTRAINT "_about_secs_items_v_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "payload"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."_about_secs_items_v" ADD CONSTRAINT "_about_secs_items_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."_about_secs_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."_about_secs_v" ADD CONSTRAINT "_about_secs_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."_pages_v_version_article_listing" ADD CONSTRAINT "_pages_v_version_article_listing_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."__pages_v_b_content_sec_v" ADD CONSTRAINT "__pages_v_b_content_sec_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."__pages_v_b_detailed_card_v_best_for_tags" ADD CONSTRAINT "__pages_v_b_detailed_card_v_best_for_tags_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."__pages_v_b_detailed_card_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."__pages_v_b_pros_cons_v_pros" ADD CONSTRAINT "__pages_v_b_pros_cons_v_pros_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."__pages_v_b_pros_cons_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."__pages_v_b_pros_cons_v_cons" ADD CONSTRAINT "__pages_v_b_pros_cons_v_cons_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."__pages_v_b_pros_cons_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."__pages_v_b_pros_cons_v" ADD CONSTRAINT "__pages_v_b_pros_cons_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."__pages_v_b_detailed_card_v" ADD CONSTRAINT "__pages_v_b_detailed_card_v_carrier_logo_id_media_id_fk" FOREIGN KEY ("carrier_logo_id") REFERENCES "payload"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."__pages_v_b_detailed_card_v" ADD CONSTRAINT "__pages_v_b_detailed_card_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."__pages_v_b_small_card_v" ADD CONSTRAINT "__pages_v_b_small_card_v_logo_id_media_id_fk" FOREIGN KEY ("logo_id") REFERENCES "payload"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."__pages_v_b_small_card_v" ADD CONSTRAINT "__pages_v_b_small_card_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."__pages_v_b_comparison_card_v" ADD CONSTRAINT "__pages_v_b_comparison_card_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."__pages_v_b_map_card_v" ADD CONSTRAINT "__pages_v_b_map_card_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."__pages_v_b_reviews_card_v" ADD CONSTRAINT "__pages_v_b_reviews_card_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."__pages_v_b_short_card_v" ADD CONSTRAINT "__pages_v_b_short_card_v_carrier_logo_id_media_id_fk" FOREIGN KEY ("carrier_logo_id") REFERENCES "payload"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."__pages_v_b_short_card_v" ADD CONSTRAINT "__pages_v_b_short_card_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."__pages_v_b_small_card_grid_v" ADD CONSTRAINT "__pages_v_b_small_card_grid_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."__pages_v_b_carrier_cards_v" ADD CONSTRAINT "__pages_v_b_carrier_cards_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."_pages_v_blocks_sources" ADD CONSTRAINT "_pages_v_blocks_sources_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."_pages_v_version_content_sections" ADD CONSTRAINT "_pages_v_version_content_sections_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."_pages_v_version_tags" ADD CONSTRAINT "_pages_v_version_tags_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."_pages_v" ADD CONSTRAINT "_pages_v_parent_id_pages_id_fk" FOREIGN KEY ("parent_id") REFERENCES "payload"."pages"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."_pages_v" ADD CONSTRAINT "_pages_v_version_site_id_sites_id_fk" FOREIGN KEY ("version_site_id") REFERENCES "payload"."sites"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."_pages_v" ADD CONSTRAINT "_pages_v_version_folder_id_folders_id_fk" FOREIGN KEY ("version_folder_id") REFERENCES "payload"."folders"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."_pages_v" ADD CONSTRAINT "_pages_v_version_hero_section_image_id_media_id_fk" FOREIGN KEY ("version_hero_section_image_id") REFERENCES "payload"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."_pages_v" ADD CONSTRAINT "_pages_v_version_seo_image_id_media_id_fk" FOREIGN KEY ("version_seo_image_id") REFERENCES "payload"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."_pages_v_texts" ADD CONSTRAINT "_pages_v_texts_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "payload"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."_pages_v_rels" ADD CONSTRAINT "_pages_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "payload"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."_pages_v_rels" ADD CONSTRAINT "_pages_v_rels_pages_fk" FOREIGN KEY ("pages_id") REFERENCES "payload"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."_pages_v_rels" ADD CONSTRAINT "_pages_v_rels_authors_fk" FOREIGN KEY ("authors_id") REFERENCES "payload"."authors"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."folders" ADD CONSTRAINT "folders_site_id_sites_id_fk" FOREIGN KEY ("site_id") REFERENCES "payload"."sites"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."folders" ADD CONSTRAINT "folders_parent_id_folders_id_fk" FOREIGN KEY ("parent_id") REFERENCES "payload"."folders"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."authors" ADD CONSTRAINT "authors_site_id_sites_id_fk" FOREIGN KEY ("site_id") REFERENCES "payload"."sites"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."authors" ADD CONSTRAINT "authors_profile_image_id_media_id_fk" FOREIGN KEY ("profile_image_id") REFERENCES "payload"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."authors" ADD CONSTRAINT "authors_seo_image_id_media_id_fk" FOREIGN KEY ("seo_image_id") REFERENCES "payload"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."authors_rels" ADD CONSTRAINT "authors_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "payload"."authors"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."authors_rels" ADD CONSTRAINT "authors_rels_pages_fk" FOREIGN KEY ("pages_id") REFERENCES "payload"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."authors_rels" ADD CONSTRAINT "authors_rels_authors_fk" FOREIGN KEY ("authors_id") REFERENCES "payload"."authors"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."_authors_v" ADD CONSTRAINT "_authors_v_parent_id_authors_id_fk" FOREIGN KEY ("parent_id") REFERENCES "payload"."authors"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."_authors_v" ADD CONSTRAINT "_authors_v_version_site_id_sites_id_fk" FOREIGN KEY ("version_site_id") REFERENCES "payload"."sites"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."_authors_v" ADD CONSTRAINT "_authors_v_version_profile_image_id_media_id_fk" FOREIGN KEY ("version_profile_image_id") REFERENCES "payload"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."_authors_v" ADD CONSTRAINT "_authors_v_version_seo_image_id_media_id_fk" FOREIGN KEY ("version_seo_image_id") REFERENCES "payload"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."_authors_v_rels" ADD CONSTRAINT "_authors_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "payload"."_authors_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."_authors_v_rels" ADD CONSTRAINT "_authors_v_rels_pages_fk" FOREIGN KEY ("pages_id") REFERENCES "payload"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."_authors_v_rels" ADD CONSTRAINT "_authors_v_rels_authors_fk" FOREIGN KEY ("authors_id") REFERENCES "payload"."authors"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."media" ADD CONSTRAINT "media_site_id_sites_id_fk" FOREIGN KEY ("site_id") REFERENCES "payload"."sites"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."nav_mega_cols_links" ADD CONSTRAINT "nav_mega_cols_links_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."nav_mega_cols"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."nav_mega_cols" ADD CONSTRAINT "nav_mega_cols_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."nav_mega"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."nav_mega_promo" ADD CONSTRAINT "nav_mega_promo_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "payload"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."nav_mega_promo" ADD CONSTRAINT "nav_mega_promo_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."nav_mega"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."nav_mega" ADD CONSTRAINT "nav_mega_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."nav_menu"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."nav_menu" ADD CONSTRAINT "nav_menu_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."site_settings"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."nav_footer_cols_links" ADD CONSTRAINT "nav_footer_cols_links_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."nav_footer_cols"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."nav_footer_cols" ADD CONSTRAINT "nav_footer_cols_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."site_settings"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."nav_footer_legal" ADD CONSTRAINT "nav_footer_legal_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."site_settings"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."org_contacts" ADD CONSTRAINT "org_contacts_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."site_settings"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."org_founders" ADD CONSTRAINT "org_founders_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."site_settings"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."org_same_as" ADD CONSTRAINT "org_same_as_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."site_settings"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."site_settings" ADD CONSTRAINT "site_settings_site_id_sites_id_fk" FOREIGN KEY ("site_id") REFERENCES "payload"."sites"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."site_settings" ADD CONSTRAINT "site_settings_logo_id_media_id_fk" FOREIGN KEY ("logo_id") REFERENCES "payload"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."site_settings" ADD CONSTRAINT "site_settings_main_footer_logo_id_media_id_fk" FOREIGN KEY ("main_footer_logo_id") REFERENCES "payload"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."site_settings" ADD CONSTRAINT "site_settings_organization_logo_id_media_id_fk" FOREIGN KEY ("organization_logo_id") REFERENCES "payload"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."site_settings_rels" ADD CONSTRAINT "site_settings_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "payload"."site_settings"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."site_settings_rels" ADD CONSTRAINT "site_settings_rels_pages_fk" FOREIGN KEY ("pages_id") REFERENCES "payload"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."site_settings_rels" ADD CONSTRAINT "site_settings_rels_authors_fk" FOREIGN KEY ("authors_id") REFERENCES "payload"."authors"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."_nav_mega_cols_links_v" ADD CONSTRAINT "_nav_mega_cols_links_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."_nav_mega_cols_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."_nav_mega_cols_v" ADD CONSTRAINT "_nav_mega_cols_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."_nav_mega_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."_nav_mega_promo_v" ADD CONSTRAINT "_nav_mega_promo_v_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "payload"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."_nav_mega_promo_v" ADD CONSTRAINT "_nav_mega_promo_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."_nav_mega_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."_nav_mega_v" ADD CONSTRAINT "_nav_mega_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."_nav_menu_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."_nav_menu_v" ADD CONSTRAINT "_nav_menu_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."_site_settings_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."_nav_footer_cols_links_v" ADD CONSTRAINT "_nav_footer_cols_links_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."_nav_footer_cols_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."_nav_footer_cols_v" ADD CONSTRAINT "_nav_footer_cols_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."_site_settings_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."_nav_footer_legal_v" ADD CONSTRAINT "_nav_footer_legal_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."_site_settings_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."_org_contacts_v" ADD CONSTRAINT "_org_contacts_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."_site_settings_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."_org_founders_v" ADD CONSTRAINT "_org_founders_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."_site_settings_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."_org_same_as_v" ADD CONSTRAINT "_org_same_as_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."_site_settings_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."_site_settings_v" ADD CONSTRAINT "_site_settings_v_parent_id_site_settings_id_fk" FOREIGN KEY ("parent_id") REFERENCES "payload"."site_settings"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."_site_settings_v" ADD CONSTRAINT "_site_settings_v_version_site_id_sites_id_fk" FOREIGN KEY ("version_site_id") REFERENCES "payload"."sites"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."_site_settings_v" ADD CONSTRAINT "_site_settings_v_version_logo_id_media_id_fk" FOREIGN KEY ("version_logo_id") REFERENCES "payload"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."_site_settings_v" ADD CONSTRAINT "_site_settings_v_version_main_footer_logo_id_media_id_fk" FOREIGN KEY ("version_main_footer_logo_id") REFERENCES "payload"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."_site_settings_v" ADD CONSTRAINT "_site_settings_v_version_organization_logo_id_media_id_fk" FOREIGN KEY ("version_organization_logo_id") REFERENCES "payload"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."_site_settings_v_rels" ADD CONSTRAINT "_site_settings_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "payload"."_site_settings_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."_site_settings_v_rels" ADD CONSTRAINT "_site_settings_v_rels_pages_fk" FOREIGN KEY ("pages_id") REFERENCES "payload"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."_site_settings_v_rels" ADD CONSTRAINT "_site_settings_v_rels_authors_fk" FOREIGN KEY ("authors_id") REFERENCES "payload"."authors"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."redirects" ADD CONSTRAINT "redirects_site_id_sites_id_fk" FOREIGN KEY ("site_id") REFERENCES "payload"."sites"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."sites_domains" ADD CONSTRAINT "sites_domains_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."sites"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."users_sites" ADD CONSTRAINT "users_sites_site_id_sites_id_fk" FOREIGN KEY ("site_id") REFERENCES "payload"."sites"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."users_sites" ADD CONSTRAINT "users_sites_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."users"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "pages_hero_section_form_order_idx" ON "payload"."pages_hero_section_form" USING btree ("_order");
  CREATE INDEX "pages_hero_section_form_parent_id_idx" ON "payload"."pages_hero_section_form" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_button_order_idx" ON "payload"."pages_blocks_button" USING btree ("_order");
  CREATE INDEX "pages_blocks_button_parent_id_idx" ON "payload"."pages_blocks_button" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_button_path_idx" ON "payload"."pages_blocks_button" USING btree ("_path");
  CREATE INDEX "pages_hero_section_hero_highlights_order_idx" ON "payload"."pages_hero_section_hero_highlights" USING btree ("_order");
  CREATE INDEX "pages_hero_section_hero_highlights_parent_id_idx" ON "payload"."pages_hero_section_hero_highlights" USING btree ("_parent_id");
  CREATE INDEX "pages_hero_section_hero_highlights_icon_idx" ON "payload"."pages_hero_section_hero_highlights" USING btree ("icon_id");
  CREATE INDEX "pages_breadcrumbs_items_order_idx" ON "payload"."pages_breadcrumbs_items" USING btree ("_order");
  CREATE INDEX "pages_breadcrumbs_items_parent_id_idx" ON "payload"."pages_breadcrumbs_items" USING btree ("_parent_id");
  CREATE INDEX "pages_b_home_hero_order_idx" ON "payload"."pages_b_home_hero" USING btree ("_order");
  CREATE INDEX "pages_b_home_hero_parent_id_idx" ON "payload"."pages_b_home_hero" USING btree ("_parent_id");
  CREATE INDEX "pages_b_home_hero_path_idx" ON "payload"."pages_b_home_hero" USING btree ("_path");
  CREATE INDEX "pages_b_home_hero_image_idx" ON "payload"."pages_b_home_hero" USING btree ("image_id");
  CREATE INDEX "pages_b_logos_logo_carousel_item_order_idx" ON "payload"."pages_b_logos_logo_carousel_item" USING btree ("_order");
  CREATE INDEX "pages_b_logos_logo_carousel_item_parent_id_idx" ON "payload"."pages_b_logos_logo_carousel_item" USING btree ("_parent_id");
  CREATE INDEX "pages_b_logos_logo_carousel_item_image_idx" ON "payload"."pages_b_logos_logo_carousel_item" USING btree ("image_id");
  CREATE INDEX "pages_b_logos_order_idx" ON "payload"."pages_b_logos" USING btree ("_order");
  CREATE INDEX "pages_b_logos_parent_id_idx" ON "payload"."pages_b_logos" USING btree ("_parent_id");
  CREATE INDEX "pages_b_logos_path_idx" ON "payload"."pages_b_logos" USING btree ("_path");
  CREATE INDEX "pages_blocks_tabs_items_order_idx" ON "payload"."pages_blocks_tabs_items" USING btree ("_order");
  CREATE INDEX "pages_blocks_tabs_items_parent_id_idx" ON "payload"."pages_blocks_tabs_items" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_tabs_order_idx" ON "payload"."pages_blocks_tabs" USING btree ("_order");
  CREATE INDEX "pages_blocks_tabs_parent_id_idx" ON "payload"."pages_blocks_tabs" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_tabs_path_idx" ON "payload"."pages_blocks_tabs" USING btree ("_path");
  CREATE INDEX "pages_b_page_sec_order_idx" ON "payload"."pages_b_page_sec" USING btree ("_order");
  CREATE INDEX "pages_b_page_sec_parent_id_idx" ON "payload"."pages_b_page_sec" USING btree ("_parent_id");
  CREATE INDEX "pages_b_page_sec_path_idx" ON "payload"."pages_b_page_sec" USING btree ("_path");
  CREATE INDEX "about_secs_items_order_idx" ON "payload"."about_secs_items" USING btree ("_order");
  CREATE INDEX "about_secs_items_parent_id_idx" ON "payload"."about_secs_items" USING btree ("_parent_id");
  CREATE INDEX "about_secs_items_image_idx" ON "payload"."about_secs_items" USING btree ("image_id");
  CREATE INDEX "about_secs_order_idx" ON "payload"."about_secs" USING btree ("_order");
  CREATE INDEX "about_secs_parent_id_idx" ON "payload"."about_secs" USING btree ("_parent_id");
  CREATE INDEX "pages_article_listing_order_idx" ON "payload"."pages_article_listing" USING btree ("_order");
  CREATE INDEX "pages_article_listing_parent_id_idx" ON "payload"."pages_article_listing" USING btree ("_parent_id");
  CREATE INDEX "pages_b_content_sec_order_idx" ON "payload"."pages_b_content_sec" USING btree ("_order");
  CREATE INDEX "pages_b_content_sec_parent_id_idx" ON "payload"."pages_b_content_sec" USING btree ("_parent_id");
  CREATE INDEX "pages_b_content_sec_path_idx" ON "payload"."pages_b_content_sec" USING btree ("_path");
  CREATE INDEX "pages_b_detailed_card_best_for_tags_order_idx" ON "payload"."pages_b_detailed_card_best_for_tags" USING btree ("_order");
  CREATE INDEX "pages_b_detailed_card_best_for_tags_parent_id_idx" ON "payload"."pages_b_detailed_card_best_for_tags" USING btree ("_parent_id");
  CREATE INDEX "pages_b_pros_cons_pros_order_idx" ON "payload"."pages_b_pros_cons_pros" USING btree ("_order");
  CREATE INDEX "pages_b_pros_cons_pros_parent_id_idx" ON "payload"."pages_b_pros_cons_pros" USING btree ("_parent_id");
  CREATE INDEX "pages_b_pros_cons_cons_order_idx" ON "payload"."pages_b_pros_cons_cons" USING btree ("_order");
  CREATE INDEX "pages_b_pros_cons_cons_parent_id_idx" ON "payload"."pages_b_pros_cons_cons" USING btree ("_parent_id");
  CREATE INDEX "pages_b_pros_cons_order_idx" ON "payload"."pages_b_pros_cons" USING btree ("_order");
  CREATE INDEX "pages_b_pros_cons_parent_id_idx" ON "payload"."pages_b_pros_cons" USING btree ("_parent_id");
  CREATE INDEX "pages_b_pros_cons_path_idx" ON "payload"."pages_b_pros_cons" USING btree ("_path");
  CREATE INDEX "pages_b_detailed_card_order_idx" ON "payload"."pages_b_detailed_card" USING btree ("_order");
  CREATE INDEX "pages_b_detailed_card_parent_id_idx" ON "payload"."pages_b_detailed_card" USING btree ("_parent_id");
  CREATE INDEX "pages_b_detailed_card_path_idx" ON "payload"."pages_b_detailed_card" USING btree ("_path");
  CREATE INDEX "pages_b_detailed_card_carrier_logo_idx" ON "payload"."pages_b_detailed_card" USING btree ("carrier_logo_id");
  CREATE INDEX "pages_b_small_card_order_idx" ON "payload"."pages_b_small_card" USING btree ("_order");
  CREATE INDEX "pages_b_small_card_parent_id_idx" ON "payload"."pages_b_small_card" USING btree ("_parent_id");
  CREATE INDEX "pages_b_small_card_path_idx" ON "payload"."pages_b_small_card" USING btree ("_path");
  CREATE INDEX "pages_b_small_card_logo_idx" ON "payload"."pages_b_small_card" USING btree ("logo_id");
  CREATE INDEX "pages_b_comparison_card_order_idx" ON "payload"."pages_b_comparison_card" USING btree ("_order");
  CREATE INDEX "pages_b_comparison_card_parent_id_idx" ON "payload"."pages_b_comparison_card" USING btree ("_parent_id");
  CREATE INDEX "pages_b_comparison_card_path_idx" ON "payload"."pages_b_comparison_card" USING btree ("_path");
  CREATE INDEX "pages_b_map_card_order_idx" ON "payload"."pages_b_map_card" USING btree ("_order");
  CREATE INDEX "pages_b_map_card_parent_id_idx" ON "payload"."pages_b_map_card" USING btree ("_parent_id");
  CREATE INDEX "pages_b_map_card_path_idx" ON "payload"."pages_b_map_card" USING btree ("_path");
  CREATE INDEX "pages_b_reviews_card_order_idx" ON "payload"."pages_b_reviews_card" USING btree ("_order");
  CREATE INDEX "pages_b_reviews_card_parent_id_idx" ON "payload"."pages_b_reviews_card" USING btree ("_parent_id");
  CREATE INDEX "pages_b_reviews_card_path_idx" ON "payload"."pages_b_reviews_card" USING btree ("_path");
  CREATE INDEX "pages_b_short_card_order_idx" ON "payload"."pages_b_short_card" USING btree ("_order");
  CREATE INDEX "pages_b_short_card_parent_id_idx" ON "payload"."pages_b_short_card" USING btree ("_parent_id");
  CREATE INDEX "pages_b_short_card_path_idx" ON "payload"."pages_b_short_card" USING btree ("_path");
  CREATE INDEX "pages_b_short_card_carrier_logo_idx" ON "payload"."pages_b_short_card" USING btree ("carrier_logo_id");
  CREATE INDEX "pages_b_small_card_grid_order_idx" ON "payload"."pages_b_small_card_grid" USING btree ("_order");
  CREATE INDEX "pages_b_small_card_grid_parent_id_idx" ON "payload"."pages_b_small_card_grid" USING btree ("_parent_id");
  CREATE INDEX "pages_b_small_card_grid_path_idx" ON "payload"."pages_b_small_card_grid" USING btree ("_path");
  CREATE INDEX "pages_b_carrier_cards_order_idx" ON "payload"."pages_b_carrier_cards" USING btree ("_order");
  CREATE INDEX "pages_b_carrier_cards_parent_id_idx" ON "payload"."pages_b_carrier_cards" USING btree ("_parent_id");
  CREATE INDEX "pages_b_carrier_cards_path_idx" ON "payload"."pages_b_carrier_cards" USING btree ("_path");
  CREATE INDEX "pages_blocks_sources_order_idx" ON "payload"."pages_blocks_sources" USING btree ("_order");
  CREATE INDEX "pages_blocks_sources_parent_id_idx" ON "payload"."pages_blocks_sources" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_sources_path_idx" ON "payload"."pages_blocks_sources" USING btree ("_path");
  CREATE INDEX "pages_content_sections_order_idx" ON "payload"."pages_content_sections" USING btree ("_order");
  CREATE INDEX "pages_content_sections_parent_id_idx" ON "payload"."pages_content_sections" USING btree ("_parent_id");
  CREATE INDEX "pages_tags_order_idx" ON "payload"."pages_tags" USING btree ("_order");
  CREATE INDEX "pages_tags_parent_id_idx" ON "payload"."pages_tags" USING btree ("_parent_id");
  CREATE INDEX "pages_site_idx" ON "payload"."pages" USING btree ("site_id");
  CREATE INDEX "pages_folder_idx" ON "payload"."pages" USING btree ("folder_id");
  CREATE INDEX "pages_slug_idx" ON "payload"."pages" USING btree ("slug");
  CREATE INDEX "pages_path_idx" ON "payload"."pages" USING btree ("path");
  CREATE INDEX "pages_hero_section_hero_section_image_idx" ON "payload"."pages" USING btree ("hero_section_image_id");
  CREATE INDEX "pages_seo_image_idx" ON "payload"."pages" USING btree ("seo_image_id");
  CREATE INDEX "pages_legacy_id_idx" ON "payload"."pages" USING btree ("legacy_id");
  CREATE INDEX "pages_updated_at_idx" ON "payload"."pages" USING btree ("updated_at");
  CREATE INDEX "pages_created_at_idx" ON "payload"."pages" USING btree ("created_at");
  CREATE INDEX "pages__status_idx" ON "payload"."pages" USING btree ("_status");
  CREATE UNIQUE INDEX "site_path_idx" ON "payload"."pages" USING btree ("site_id","path");
  CREATE INDEX "pages_texts_order_parent" ON "payload"."pages_texts" USING btree ("order","parent_id");
  CREATE INDEX "pages_rels_order_idx" ON "payload"."pages_rels" USING btree ("order");
  CREATE INDEX "pages_rels_parent_idx" ON "payload"."pages_rels" USING btree ("parent_id");
  CREATE INDEX "pages_rels_path_idx" ON "payload"."pages_rels" USING btree ("path");
  CREATE INDEX "pages_rels_pages_id_idx" ON "payload"."pages_rels" USING btree ("pages_id");
  CREATE INDEX "pages_rels_authors_id_idx" ON "payload"."pages_rels" USING btree ("authors_id");
  CREATE INDEX "_pages_v_version_hero_section_form_order_idx" ON "payload"."_pages_v_version_hero_section_form" USING btree ("_order");
  CREATE INDEX "_pages_v_version_hero_section_form_parent_id_idx" ON "payload"."_pages_v_version_hero_section_form" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_button_order_idx" ON "payload"."_pages_v_blocks_button" USING btree ("_order");
  CREATE INDEX "_pages_v_blocks_button_parent_id_idx" ON "payload"."_pages_v_blocks_button" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_button_path_idx" ON "payload"."_pages_v_blocks_button" USING btree ("_path");
  CREATE INDEX "_pages_v_version_hero_section_hero_highlights_order_idx" ON "payload"."_pages_v_version_hero_section_hero_highlights" USING btree ("_order");
  CREATE INDEX "_pages_v_version_hero_section_hero_highlights_parent_id_idx" ON "payload"."_pages_v_version_hero_section_hero_highlights" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_version_hero_section_hero_highlights_icon_idx" ON "payload"."_pages_v_version_hero_section_hero_highlights" USING btree ("icon_id");
  CREATE INDEX "_pages_v_version_breadcrumbs_items_order_idx" ON "payload"."_pages_v_version_breadcrumbs_items" USING btree ("_order");
  CREATE INDEX "_pages_v_version_breadcrumbs_items_parent_id_idx" ON "payload"."_pages_v_version_breadcrumbs_items" USING btree ("_parent_id");
  CREATE INDEX "__pages_v_b_home_hero_v_order_idx" ON "payload"."__pages_v_b_home_hero_v" USING btree ("_order");
  CREATE INDEX "__pages_v_b_home_hero_v_parent_id_idx" ON "payload"."__pages_v_b_home_hero_v" USING btree ("_parent_id");
  CREATE INDEX "__pages_v_b_home_hero_v_path_idx" ON "payload"."__pages_v_b_home_hero_v" USING btree ("_path");
  CREATE INDEX "__pages_v_b_home_hero_v_image_idx" ON "payload"."__pages_v_b_home_hero_v" USING btree ("image_id");
  CREATE INDEX "__pages_v_b_logos_v_logo_carousel_item_order_idx" ON "payload"."__pages_v_b_logos_v_logo_carousel_item" USING btree ("_order");
  CREATE INDEX "__pages_v_b_logos_v_logo_carousel_item_parent_id_idx" ON "payload"."__pages_v_b_logos_v_logo_carousel_item" USING btree ("_parent_id");
  CREATE INDEX "__pages_v_b_logos_v_logo_carousel_item_image_idx" ON "payload"."__pages_v_b_logos_v_logo_carousel_item" USING btree ("image_id");
  CREATE INDEX "__pages_v_b_logos_v_order_idx" ON "payload"."__pages_v_b_logos_v" USING btree ("_order");
  CREATE INDEX "__pages_v_b_logos_v_parent_id_idx" ON "payload"."__pages_v_b_logos_v" USING btree ("_parent_id");
  CREATE INDEX "__pages_v_b_logos_v_path_idx" ON "payload"."__pages_v_b_logos_v" USING btree ("_path");
  CREATE INDEX "_pages_v_blocks_tabs_items_order_idx" ON "payload"."_pages_v_blocks_tabs_items" USING btree ("_order");
  CREATE INDEX "_pages_v_blocks_tabs_items_parent_id_idx" ON "payload"."_pages_v_blocks_tabs_items" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_tabs_order_idx" ON "payload"."_pages_v_blocks_tabs" USING btree ("_order");
  CREATE INDEX "_pages_v_blocks_tabs_parent_id_idx" ON "payload"."_pages_v_blocks_tabs" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_tabs_path_idx" ON "payload"."_pages_v_blocks_tabs" USING btree ("_path");
  CREATE INDEX "__pages_v_b_page_sec_v_order_idx" ON "payload"."__pages_v_b_page_sec_v" USING btree ("_order");
  CREATE INDEX "__pages_v_b_page_sec_v_parent_id_idx" ON "payload"."__pages_v_b_page_sec_v" USING btree ("_parent_id");
  CREATE INDEX "__pages_v_b_page_sec_v_path_idx" ON "payload"."__pages_v_b_page_sec_v" USING btree ("_path");
  CREATE INDEX "_about_secs_items_v_order_idx" ON "payload"."_about_secs_items_v" USING btree ("_order");
  CREATE INDEX "_about_secs_items_v_parent_id_idx" ON "payload"."_about_secs_items_v" USING btree ("_parent_id");
  CREATE INDEX "_about_secs_items_v_image_idx" ON "payload"."_about_secs_items_v" USING btree ("image_id");
  CREATE INDEX "_about_secs_v_order_idx" ON "payload"."_about_secs_v" USING btree ("_order");
  CREATE INDEX "_about_secs_v_parent_id_idx" ON "payload"."_about_secs_v" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_version_article_listing_order_idx" ON "payload"."_pages_v_version_article_listing" USING btree ("_order");
  CREATE INDEX "_pages_v_version_article_listing_parent_id_idx" ON "payload"."_pages_v_version_article_listing" USING btree ("_parent_id");
  CREATE INDEX "__pages_v_b_content_sec_v_order_idx" ON "payload"."__pages_v_b_content_sec_v" USING btree ("_order");
  CREATE INDEX "__pages_v_b_content_sec_v_parent_id_idx" ON "payload"."__pages_v_b_content_sec_v" USING btree ("_parent_id");
  CREATE INDEX "__pages_v_b_content_sec_v_path_idx" ON "payload"."__pages_v_b_content_sec_v" USING btree ("_path");
  CREATE INDEX "__pages_v_b_detailed_card_v_best_for_tags_order_idx" ON "payload"."__pages_v_b_detailed_card_v_best_for_tags" USING btree ("_order");
  CREATE INDEX "__pages_v_b_detailed_card_v_best_for_tags_parent_id_idx" ON "payload"."__pages_v_b_detailed_card_v_best_for_tags" USING btree ("_parent_id");
  CREATE INDEX "__pages_v_b_pros_cons_v_pros_order_idx" ON "payload"."__pages_v_b_pros_cons_v_pros" USING btree ("_order");
  CREATE INDEX "__pages_v_b_pros_cons_v_pros_parent_id_idx" ON "payload"."__pages_v_b_pros_cons_v_pros" USING btree ("_parent_id");
  CREATE INDEX "__pages_v_b_pros_cons_v_cons_order_idx" ON "payload"."__pages_v_b_pros_cons_v_cons" USING btree ("_order");
  CREATE INDEX "__pages_v_b_pros_cons_v_cons_parent_id_idx" ON "payload"."__pages_v_b_pros_cons_v_cons" USING btree ("_parent_id");
  CREATE INDEX "__pages_v_b_pros_cons_v_order_idx" ON "payload"."__pages_v_b_pros_cons_v" USING btree ("_order");
  CREATE INDEX "__pages_v_b_pros_cons_v_parent_id_idx" ON "payload"."__pages_v_b_pros_cons_v" USING btree ("_parent_id");
  CREATE INDEX "__pages_v_b_pros_cons_v_path_idx" ON "payload"."__pages_v_b_pros_cons_v" USING btree ("_path");
  CREATE INDEX "__pages_v_b_detailed_card_v_order_idx" ON "payload"."__pages_v_b_detailed_card_v" USING btree ("_order");
  CREATE INDEX "__pages_v_b_detailed_card_v_parent_id_idx" ON "payload"."__pages_v_b_detailed_card_v" USING btree ("_parent_id");
  CREATE INDEX "__pages_v_b_detailed_card_v_path_idx" ON "payload"."__pages_v_b_detailed_card_v" USING btree ("_path");
  CREATE INDEX "__pages_v_b_detailed_card_v_carrier_logo_idx" ON "payload"."__pages_v_b_detailed_card_v" USING btree ("carrier_logo_id");
  CREATE INDEX "__pages_v_b_small_card_v_order_idx" ON "payload"."__pages_v_b_small_card_v" USING btree ("_order");
  CREATE INDEX "__pages_v_b_small_card_v_parent_id_idx" ON "payload"."__pages_v_b_small_card_v" USING btree ("_parent_id");
  CREATE INDEX "__pages_v_b_small_card_v_path_idx" ON "payload"."__pages_v_b_small_card_v" USING btree ("_path");
  CREATE INDEX "__pages_v_b_small_card_v_logo_idx" ON "payload"."__pages_v_b_small_card_v" USING btree ("logo_id");
  CREATE INDEX "__pages_v_b_comparison_card_v_order_idx" ON "payload"."__pages_v_b_comparison_card_v" USING btree ("_order");
  CREATE INDEX "__pages_v_b_comparison_card_v_parent_id_idx" ON "payload"."__pages_v_b_comparison_card_v" USING btree ("_parent_id");
  CREATE INDEX "__pages_v_b_comparison_card_v_path_idx" ON "payload"."__pages_v_b_comparison_card_v" USING btree ("_path");
  CREATE INDEX "__pages_v_b_map_card_v_order_idx" ON "payload"."__pages_v_b_map_card_v" USING btree ("_order");
  CREATE INDEX "__pages_v_b_map_card_v_parent_id_idx" ON "payload"."__pages_v_b_map_card_v" USING btree ("_parent_id");
  CREATE INDEX "__pages_v_b_map_card_v_path_idx" ON "payload"."__pages_v_b_map_card_v" USING btree ("_path");
  CREATE INDEX "__pages_v_b_reviews_card_v_order_idx" ON "payload"."__pages_v_b_reviews_card_v" USING btree ("_order");
  CREATE INDEX "__pages_v_b_reviews_card_v_parent_id_idx" ON "payload"."__pages_v_b_reviews_card_v" USING btree ("_parent_id");
  CREATE INDEX "__pages_v_b_reviews_card_v_path_idx" ON "payload"."__pages_v_b_reviews_card_v" USING btree ("_path");
  CREATE INDEX "__pages_v_b_short_card_v_order_idx" ON "payload"."__pages_v_b_short_card_v" USING btree ("_order");
  CREATE INDEX "__pages_v_b_short_card_v_parent_id_idx" ON "payload"."__pages_v_b_short_card_v" USING btree ("_parent_id");
  CREATE INDEX "__pages_v_b_short_card_v_path_idx" ON "payload"."__pages_v_b_short_card_v" USING btree ("_path");
  CREATE INDEX "__pages_v_b_short_card_v_carrier_logo_idx" ON "payload"."__pages_v_b_short_card_v" USING btree ("carrier_logo_id");
  CREATE INDEX "__pages_v_b_small_card_grid_v_order_idx" ON "payload"."__pages_v_b_small_card_grid_v" USING btree ("_order");
  CREATE INDEX "__pages_v_b_small_card_grid_v_parent_id_idx" ON "payload"."__pages_v_b_small_card_grid_v" USING btree ("_parent_id");
  CREATE INDEX "__pages_v_b_small_card_grid_v_path_idx" ON "payload"."__pages_v_b_small_card_grid_v" USING btree ("_path");
  CREATE INDEX "__pages_v_b_carrier_cards_v_order_idx" ON "payload"."__pages_v_b_carrier_cards_v" USING btree ("_order");
  CREATE INDEX "__pages_v_b_carrier_cards_v_parent_id_idx" ON "payload"."__pages_v_b_carrier_cards_v" USING btree ("_parent_id");
  CREATE INDEX "__pages_v_b_carrier_cards_v_path_idx" ON "payload"."__pages_v_b_carrier_cards_v" USING btree ("_path");
  CREATE INDEX "_pages_v_blocks_sources_order_idx" ON "payload"."_pages_v_blocks_sources" USING btree ("_order");
  CREATE INDEX "_pages_v_blocks_sources_parent_id_idx" ON "payload"."_pages_v_blocks_sources" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_sources_path_idx" ON "payload"."_pages_v_blocks_sources" USING btree ("_path");
  CREATE INDEX "_pages_v_version_content_sections_order_idx" ON "payload"."_pages_v_version_content_sections" USING btree ("_order");
  CREATE INDEX "_pages_v_version_content_sections_parent_id_idx" ON "payload"."_pages_v_version_content_sections" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_version_tags_order_idx" ON "payload"."_pages_v_version_tags" USING btree ("_order");
  CREATE INDEX "_pages_v_version_tags_parent_id_idx" ON "payload"."_pages_v_version_tags" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_parent_idx" ON "payload"."_pages_v" USING btree ("parent_id");
  CREATE INDEX "_pages_v_version_version_site_idx" ON "payload"."_pages_v" USING btree ("version_site_id");
  CREATE INDEX "_pages_v_version_version_folder_idx" ON "payload"."_pages_v" USING btree ("version_folder_id");
  CREATE INDEX "_pages_v_version_version_slug_idx" ON "payload"."_pages_v" USING btree ("version_slug");
  CREATE INDEX "_pages_v_version_version_path_idx" ON "payload"."_pages_v" USING btree ("version_path");
  CREATE INDEX "_pages_v_version_hero_section_version_hero_section_image_idx" ON "payload"."_pages_v" USING btree ("version_hero_section_image_id");
  CREATE INDEX "_pages_v_version_version_seo_image_idx" ON "payload"."_pages_v" USING btree ("version_seo_image_id");
  CREATE INDEX "_pages_v_version_version_legacy_id_idx" ON "payload"."_pages_v" USING btree ("version_legacy_id");
  CREATE INDEX "_pages_v_version_version_updated_at_idx" ON "payload"."_pages_v" USING btree ("version_updated_at");
  CREATE INDEX "_pages_v_version_version_created_at_idx" ON "payload"."_pages_v" USING btree ("version_created_at");
  CREATE INDEX "_pages_v_version_version__status_idx" ON "payload"."_pages_v" USING btree ("version__status");
  CREATE INDEX "_pages_v_created_at_idx" ON "payload"."_pages_v" USING btree ("created_at");
  CREATE INDEX "_pages_v_updated_at_idx" ON "payload"."_pages_v" USING btree ("updated_at");
  CREATE INDEX "_pages_v_latest_idx" ON "payload"."_pages_v" USING btree ("latest");
  CREATE INDEX "_pages_v_autosave_idx" ON "payload"."_pages_v" USING btree ("autosave");
  CREATE INDEX "version_site_version_path_idx" ON "payload"."_pages_v" USING btree ("version_site_id","version_path");
  CREATE INDEX "_pages_v_texts_order_parent" ON "payload"."_pages_v_texts" USING btree ("order","parent_id");
  CREATE INDEX "_pages_v_rels_order_idx" ON "payload"."_pages_v_rels" USING btree ("order");
  CREATE INDEX "_pages_v_rels_parent_idx" ON "payload"."_pages_v_rels" USING btree ("parent_id");
  CREATE INDEX "_pages_v_rels_path_idx" ON "payload"."_pages_v_rels" USING btree ("path");
  CREATE INDEX "_pages_v_rels_pages_id_idx" ON "payload"."_pages_v_rels" USING btree ("pages_id");
  CREATE INDEX "_pages_v_rels_authors_id_idx" ON "payload"."_pages_v_rels" USING btree ("authors_id");
  CREATE INDEX "folders_site_idx" ON "payload"."folders" USING btree ("site_id");
  CREATE INDEX "folders_parent_idx" ON "payload"."folders" USING btree ("parent_id");
  CREATE INDEX "folders_path_idx" ON "payload"."folders" USING btree ("path");
  CREATE INDEX "folders_legacy_id_idx" ON "payload"."folders" USING btree ("legacy_id");
  CREATE INDEX "folders_updated_at_idx" ON "payload"."folders" USING btree ("updated_at");
  CREATE INDEX "folders_created_at_idx" ON "payload"."folders" USING btree ("created_at");
  CREATE UNIQUE INDEX "site_path_1_idx" ON "payload"."folders" USING btree ("site_id","path");
  CREATE INDEX "authors_site_idx" ON "payload"."authors" USING btree ("site_id");
  CREATE INDEX "authors_slug_idx" ON "payload"."authors" USING btree ("slug");
  CREATE INDEX "authors_path_idx" ON "payload"."authors" USING btree ("path");
  CREATE INDEX "authors_profile_image_idx" ON "payload"."authors" USING btree ("profile_image_id");
  CREATE INDEX "authors_seo_image_idx" ON "payload"."authors" USING btree ("seo_image_id");
  CREATE INDEX "authors_legacy_id_idx" ON "payload"."authors" USING btree ("legacy_id");
  CREATE INDEX "authors_updated_at_idx" ON "payload"."authors" USING btree ("updated_at");
  CREATE INDEX "authors_created_at_idx" ON "payload"."authors" USING btree ("created_at");
  CREATE INDEX "authors__status_idx" ON "payload"."authors" USING btree ("_status");
  CREATE UNIQUE INDEX "site_path_2_idx" ON "payload"."authors" USING btree ("site_id","path");
  CREATE INDEX "authors_rels_order_idx" ON "payload"."authors_rels" USING btree ("order");
  CREATE INDEX "authors_rels_parent_idx" ON "payload"."authors_rels" USING btree ("parent_id");
  CREATE INDEX "authors_rels_path_idx" ON "payload"."authors_rels" USING btree ("path");
  CREATE INDEX "authors_rels_pages_id_idx" ON "payload"."authors_rels" USING btree ("pages_id");
  CREATE INDEX "authors_rels_authors_id_idx" ON "payload"."authors_rels" USING btree ("authors_id");
  CREATE INDEX "_authors_v_parent_idx" ON "payload"."_authors_v" USING btree ("parent_id");
  CREATE INDEX "_authors_v_version_version_site_idx" ON "payload"."_authors_v" USING btree ("version_site_id");
  CREATE INDEX "_authors_v_version_version_slug_idx" ON "payload"."_authors_v" USING btree ("version_slug");
  CREATE INDEX "_authors_v_version_version_path_idx" ON "payload"."_authors_v" USING btree ("version_path");
  CREATE INDEX "_authors_v_version_version_profile_image_idx" ON "payload"."_authors_v" USING btree ("version_profile_image_id");
  CREATE INDEX "_authors_v_version_version_seo_image_idx" ON "payload"."_authors_v" USING btree ("version_seo_image_id");
  CREATE INDEX "_authors_v_version_version_legacy_id_idx" ON "payload"."_authors_v" USING btree ("version_legacy_id");
  CREATE INDEX "_authors_v_version_version_updated_at_idx" ON "payload"."_authors_v" USING btree ("version_updated_at");
  CREATE INDEX "_authors_v_version_version_created_at_idx" ON "payload"."_authors_v" USING btree ("version_created_at");
  CREATE INDEX "_authors_v_version_version__status_idx" ON "payload"."_authors_v" USING btree ("version__status");
  CREATE INDEX "_authors_v_created_at_idx" ON "payload"."_authors_v" USING btree ("created_at");
  CREATE INDEX "_authors_v_updated_at_idx" ON "payload"."_authors_v" USING btree ("updated_at");
  CREATE INDEX "_authors_v_latest_idx" ON "payload"."_authors_v" USING btree ("latest");
  CREATE INDEX "_authors_v_autosave_idx" ON "payload"."_authors_v" USING btree ("autosave");
  CREATE INDEX "version_site_version_path_1_idx" ON "payload"."_authors_v" USING btree ("version_site_id","version_path");
  CREATE INDEX "_authors_v_rels_order_idx" ON "payload"."_authors_v_rels" USING btree ("order");
  CREATE INDEX "_authors_v_rels_parent_idx" ON "payload"."_authors_v_rels" USING btree ("parent_id");
  CREATE INDEX "_authors_v_rels_path_idx" ON "payload"."_authors_v_rels" USING btree ("path");
  CREATE INDEX "_authors_v_rels_pages_id_idx" ON "payload"."_authors_v_rels" USING btree ("pages_id");
  CREATE INDEX "_authors_v_rels_authors_id_idx" ON "payload"."_authors_v_rels" USING btree ("authors_id");
  CREATE INDEX "media_site_idx" ON "payload"."media" USING btree ("site_id");
  CREATE INDEX "media_legacy_id_idx" ON "payload"."media" USING btree ("legacy_id");
  CREATE INDEX "media_updated_at_idx" ON "payload"."media" USING btree ("updated_at");
  CREATE INDEX "media_created_at_idx" ON "payload"."media" USING btree ("created_at");
  CREATE UNIQUE INDEX "media_filename_idx" ON "payload"."media" USING btree ("filename");
  CREATE INDEX "nav_mega_cols_links_order_idx" ON "payload"."nav_mega_cols_links" USING btree ("_order");
  CREATE INDEX "nav_mega_cols_links_parent_id_idx" ON "payload"."nav_mega_cols_links" USING btree ("_parent_id");
  CREATE INDEX "nav_mega_cols_order_idx" ON "payload"."nav_mega_cols" USING btree ("_order");
  CREATE INDEX "nav_mega_cols_parent_id_idx" ON "payload"."nav_mega_cols" USING btree ("_parent_id");
  CREATE INDEX "nav_mega_promo_order_idx" ON "payload"."nav_mega_promo" USING btree ("_order");
  CREATE INDEX "nav_mega_promo_parent_id_idx" ON "payload"."nav_mega_promo" USING btree ("_parent_id");
  CREATE INDEX "nav_mega_promo_image_idx" ON "payload"."nav_mega_promo" USING btree ("image_id");
  CREATE INDEX "nav_mega_order_idx" ON "payload"."nav_mega" USING btree ("_order");
  CREATE INDEX "nav_mega_parent_id_idx" ON "payload"."nav_mega" USING btree ("_parent_id");
  CREATE INDEX "nav_menu_order_idx" ON "payload"."nav_menu" USING btree ("_order");
  CREATE INDEX "nav_menu_parent_id_idx" ON "payload"."nav_menu" USING btree ("_parent_id");
  CREATE INDEX "nav_footer_cols_links_order_idx" ON "payload"."nav_footer_cols_links" USING btree ("_order");
  CREATE INDEX "nav_footer_cols_links_parent_id_idx" ON "payload"."nav_footer_cols_links" USING btree ("_parent_id");
  CREATE INDEX "nav_footer_cols_order_idx" ON "payload"."nav_footer_cols" USING btree ("_order");
  CREATE INDEX "nav_footer_cols_parent_id_idx" ON "payload"."nav_footer_cols" USING btree ("_parent_id");
  CREATE INDEX "nav_footer_legal_order_idx" ON "payload"."nav_footer_legal" USING btree ("_order");
  CREATE INDEX "nav_footer_legal_parent_id_idx" ON "payload"."nav_footer_legal" USING btree ("_parent_id");
  CREATE INDEX "org_contacts_order_idx" ON "payload"."org_contacts" USING btree ("_order");
  CREATE INDEX "org_contacts_parent_id_idx" ON "payload"."org_contacts" USING btree ("_parent_id");
  CREATE INDEX "org_founders_order_idx" ON "payload"."org_founders" USING btree ("_order");
  CREATE INDEX "org_founders_parent_id_idx" ON "payload"."org_founders" USING btree ("_parent_id");
  CREATE INDEX "org_same_as_order_idx" ON "payload"."org_same_as" USING btree ("_order");
  CREATE INDEX "org_same_as_parent_id_idx" ON "payload"."org_same_as" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "site_settings_site_idx" ON "payload"."site_settings" USING btree ("site_id");
  CREATE INDEX "site_settings_logo_idx" ON "payload"."site_settings" USING btree ("logo_id");
  CREATE INDEX "site_settings_main_footer_main_footer_logo_idx" ON "payload"."site_settings" USING btree ("main_footer_logo_id");
  CREATE INDEX "site_settings_organization_organization_logo_idx" ON "payload"."site_settings" USING btree ("organization_logo_id");
  CREATE INDEX "site_settings_updated_at_idx" ON "payload"."site_settings" USING btree ("updated_at");
  CREATE INDEX "site_settings_created_at_idx" ON "payload"."site_settings" USING btree ("created_at");
  CREATE INDEX "site_settings__status_idx" ON "payload"."site_settings" USING btree ("_status");
  CREATE INDEX "site_settings_rels_order_idx" ON "payload"."site_settings_rels" USING btree ("order");
  CREATE INDEX "site_settings_rels_parent_idx" ON "payload"."site_settings_rels" USING btree ("parent_id");
  CREATE INDEX "site_settings_rels_path_idx" ON "payload"."site_settings_rels" USING btree ("path");
  CREATE INDEX "site_settings_rels_pages_id_idx" ON "payload"."site_settings_rels" USING btree ("pages_id");
  CREATE INDEX "site_settings_rels_authors_id_idx" ON "payload"."site_settings_rels" USING btree ("authors_id");
  CREATE INDEX "_nav_mega_cols_links_v_order_idx" ON "payload"."_nav_mega_cols_links_v" USING btree ("_order");
  CREATE INDEX "_nav_mega_cols_links_v_parent_id_idx" ON "payload"."_nav_mega_cols_links_v" USING btree ("_parent_id");
  CREATE INDEX "_nav_mega_cols_v_order_idx" ON "payload"."_nav_mega_cols_v" USING btree ("_order");
  CREATE INDEX "_nav_mega_cols_v_parent_id_idx" ON "payload"."_nav_mega_cols_v" USING btree ("_parent_id");
  CREATE INDEX "_nav_mega_promo_v_order_idx" ON "payload"."_nav_mega_promo_v" USING btree ("_order");
  CREATE INDEX "_nav_mega_promo_v_parent_id_idx" ON "payload"."_nav_mega_promo_v" USING btree ("_parent_id");
  CREATE INDEX "_nav_mega_promo_v_image_idx" ON "payload"."_nav_mega_promo_v" USING btree ("image_id");
  CREATE INDEX "_nav_mega_v_order_idx" ON "payload"."_nav_mega_v" USING btree ("_order");
  CREATE INDEX "_nav_mega_v_parent_id_idx" ON "payload"."_nav_mega_v" USING btree ("_parent_id");
  CREATE INDEX "_nav_menu_v_order_idx" ON "payload"."_nav_menu_v" USING btree ("_order");
  CREATE INDEX "_nav_menu_v_parent_id_idx" ON "payload"."_nav_menu_v" USING btree ("_parent_id");
  CREATE INDEX "_nav_footer_cols_links_v_order_idx" ON "payload"."_nav_footer_cols_links_v" USING btree ("_order");
  CREATE INDEX "_nav_footer_cols_links_v_parent_id_idx" ON "payload"."_nav_footer_cols_links_v" USING btree ("_parent_id");
  CREATE INDEX "_nav_footer_cols_v_order_idx" ON "payload"."_nav_footer_cols_v" USING btree ("_order");
  CREATE INDEX "_nav_footer_cols_v_parent_id_idx" ON "payload"."_nav_footer_cols_v" USING btree ("_parent_id");
  CREATE INDEX "_nav_footer_legal_v_order_idx" ON "payload"."_nav_footer_legal_v" USING btree ("_order");
  CREATE INDEX "_nav_footer_legal_v_parent_id_idx" ON "payload"."_nav_footer_legal_v" USING btree ("_parent_id");
  CREATE INDEX "_org_contacts_v_order_idx" ON "payload"."_org_contacts_v" USING btree ("_order");
  CREATE INDEX "_org_contacts_v_parent_id_idx" ON "payload"."_org_contacts_v" USING btree ("_parent_id");
  CREATE INDEX "_org_founders_v_order_idx" ON "payload"."_org_founders_v" USING btree ("_order");
  CREATE INDEX "_org_founders_v_parent_id_idx" ON "payload"."_org_founders_v" USING btree ("_parent_id");
  CREATE INDEX "_org_same_as_v_order_idx" ON "payload"."_org_same_as_v" USING btree ("_order");
  CREATE INDEX "_org_same_as_v_parent_id_idx" ON "payload"."_org_same_as_v" USING btree ("_parent_id");
  CREATE INDEX "_site_settings_v_parent_idx" ON "payload"."_site_settings_v" USING btree ("parent_id");
  CREATE INDEX "_site_settings_v_version_version_site_idx" ON "payload"."_site_settings_v" USING btree ("version_site_id");
  CREATE INDEX "_site_settings_v_version_version_logo_idx" ON "payload"."_site_settings_v" USING btree ("version_logo_id");
  CREATE INDEX "_site_settings_v_version_main_footer_version_main_footer_idx" ON "payload"."_site_settings_v" USING btree ("version_main_footer_logo_id");
  CREATE INDEX "_site_settings_v_version_organization_version_organizati_idx" ON "payload"."_site_settings_v" USING btree ("version_organization_logo_id");
  CREATE INDEX "_site_settings_v_version_version_updated_at_idx" ON "payload"."_site_settings_v" USING btree ("version_updated_at");
  CREATE INDEX "_site_settings_v_version_version_created_at_idx" ON "payload"."_site_settings_v" USING btree ("version_created_at");
  CREATE INDEX "_site_settings_v_version_version__status_idx" ON "payload"."_site_settings_v" USING btree ("version__status");
  CREATE INDEX "_site_settings_v_created_at_idx" ON "payload"."_site_settings_v" USING btree ("created_at");
  CREATE INDEX "_site_settings_v_updated_at_idx" ON "payload"."_site_settings_v" USING btree ("updated_at");
  CREATE INDEX "_site_settings_v_latest_idx" ON "payload"."_site_settings_v" USING btree ("latest");
  CREATE INDEX "_site_settings_v_rels_order_idx" ON "payload"."_site_settings_v_rels" USING btree ("order");
  CREATE INDEX "_site_settings_v_rels_parent_idx" ON "payload"."_site_settings_v_rels" USING btree ("parent_id");
  CREATE INDEX "_site_settings_v_rels_path_idx" ON "payload"."_site_settings_v_rels" USING btree ("path");
  CREATE INDEX "_site_settings_v_rels_pages_id_idx" ON "payload"."_site_settings_v_rels" USING btree ("pages_id");
  CREATE INDEX "_site_settings_v_rels_authors_id_idx" ON "payload"."_site_settings_v_rels" USING btree ("authors_id");
  CREATE INDEX "redirects_site_idx" ON "payload"."redirects" USING btree ("site_id");
  CREATE INDEX "redirects_from_idx" ON "payload"."redirects" USING btree ("from");
  CREATE INDEX "redirects_to_idx" ON "payload"."redirects" USING btree ("to");
  CREATE INDEX "redirects_updated_at_idx" ON "payload"."redirects" USING btree ("updated_at");
  CREATE INDEX "redirects_created_at_idx" ON "payload"."redirects" USING btree ("created_at");
  CREATE UNIQUE INDEX "site_from_idx" ON "payload"."redirects" USING btree ("site_id","from");
  CREATE INDEX "sites_domains_order_idx" ON "payload"."sites_domains" USING btree ("_order");
  CREATE INDEX "sites_domains_parent_id_idx" ON "payload"."sites_domains" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "sites_slug_idx" ON "payload"."sites" USING btree ("slug");
  CREATE INDEX "sites_updated_at_idx" ON "payload"."sites" USING btree ("updated_at");
  CREATE INDEX "sites_created_at_idx" ON "payload"."sites" USING btree ("created_at");
  CREATE INDEX "users_sites_order_idx" ON "payload"."users_sites" USING btree ("_order");
  CREATE INDEX "users_sites_parent_id_idx" ON "payload"."users_sites" USING btree ("_parent_id");
  CREATE INDEX "users_sites_site_idx" ON "payload"."users_sites" USING btree ("site_id");
  ALTER TABLE "payload"."payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_pages_fk" FOREIGN KEY ("pages_id") REFERENCES "payload"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_folders_fk" FOREIGN KEY ("folders_id") REFERENCES "payload"."folders"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_authors_fk" FOREIGN KEY ("authors_id") REFERENCES "payload"."authors"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "payload"."media"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_site_settings_fk" FOREIGN KEY ("site_settings_id") REFERENCES "payload"."site_settings"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_redirects_fk" FOREIGN KEY ("redirects_id") REFERENCES "payload"."redirects"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_sites_fk" FOREIGN KEY ("sites_id") REFERENCES "payload"."sites"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_pages_id_idx" ON "payload"."payload_locked_documents_rels" USING btree ("pages_id");
  CREATE INDEX "payload_locked_documents_rels_folders_id_idx" ON "payload"."payload_locked_documents_rels" USING btree ("folders_id");
  CREATE INDEX "payload_locked_documents_rels_authors_id_idx" ON "payload"."payload_locked_documents_rels" USING btree ("authors_id");
  CREATE INDEX "payload_locked_documents_rels_media_id_idx" ON "payload"."payload_locked_documents_rels" USING btree ("media_id");
  CREATE INDEX "payload_locked_documents_rels_site_settings_id_idx" ON "payload"."payload_locked_documents_rels" USING btree ("site_settings_id");
  CREATE INDEX "payload_locked_documents_rels_redirects_id_idx" ON "payload"."payload_locked_documents_rels" USING btree ("redirects_id");
  CREATE INDEX "payload_locked_documents_rels_sites_id_idx" ON "payload"."payload_locked_documents_rels" USING btree ("sites_id");`);
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "payload"."pages_hero_section_form" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."pages_blocks_button" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."pages_hero_section_hero_highlights" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."pages_breadcrumbs_items" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."pages_b_home_hero" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."pages_b_logos_logo_carousel_item" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."pages_b_logos" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."pages_blocks_tabs_items" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."pages_blocks_tabs" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."pages_b_page_sec" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."about_secs_items" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."about_secs" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."pages_article_listing" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."pages_b_content_sec" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."pages_b_detailed_card_best_for_tags" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."pages_b_pros_cons_pros" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."pages_b_pros_cons_cons" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."pages_b_pros_cons" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."pages_b_detailed_card" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."pages_b_small_card" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."pages_b_comparison_card" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."pages_b_map_card" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."pages_b_reviews_card" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."pages_b_short_card" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."pages_b_small_card_grid" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."pages_b_carrier_cards" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."pages_blocks_sources" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."pages_content_sections" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."pages_tags" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."pages" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."pages_texts" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."pages_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."_pages_v_version_hero_section_form" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."_pages_v_blocks_button" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."_pages_v_version_hero_section_hero_highlights" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."_pages_v_version_breadcrumbs_items" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."__pages_v_b_home_hero_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."__pages_v_b_logos_v_logo_carousel_item" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."__pages_v_b_logos_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."_pages_v_blocks_tabs_items" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."_pages_v_blocks_tabs" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."__pages_v_b_page_sec_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."_about_secs_items_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."_about_secs_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."_pages_v_version_article_listing" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."__pages_v_b_content_sec_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."__pages_v_b_detailed_card_v_best_for_tags" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."__pages_v_b_pros_cons_v_pros" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."__pages_v_b_pros_cons_v_cons" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."__pages_v_b_pros_cons_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."__pages_v_b_detailed_card_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."__pages_v_b_small_card_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."__pages_v_b_comparison_card_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."__pages_v_b_map_card_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."__pages_v_b_reviews_card_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."__pages_v_b_short_card_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."__pages_v_b_small_card_grid_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."__pages_v_b_carrier_cards_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."_pages_v_blocks_sources" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."_pages_v_version_content_sections" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."_pages_v_version_tags" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."_pages_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."_pages_v_texts" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."_pages_v_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."folders" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."authors" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."authors_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."_authors_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."_authors_v_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."media" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."nav_mega_cols_links" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."nav_mega_cols" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."nav_mega_promo" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."nav_mega" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."nav_menu" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."nav_footer_cols_links" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."nav_footer_cols" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."nav_footer_legal" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."org_contacts" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."org_founders" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."org_same_as" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."site_settings" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."site_settings_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."_nav_mega_cols_links_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."_nav_mega_cols_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."_nav_mega_promo_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."_nav_mega_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."_nav_menu_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."_nav_footer_cols_links_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."_nav_footer_cols_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."_nav_footer_legal_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."_org_contacts_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."_org_founders_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."_org_same_as_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."_site_settings_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."_site_settings_v_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."redirects" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."sites_domains" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."sites" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."users_sites" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "payload"."pages_hero_section_form" CASCADE;
  DROP TABLE "payload"."pages_blocks_button" CASCADE;
  DROP TABLE "payload"."pages_hero_section_hero_highlights" CASCADE;
  DROP TABLE "payload"."pages_breadcrumbs_items" CASCADE;
  DROP TABLE "payload"."pages_b_home_hero" CASCADE;
  DROP TABLE "payload"."pages_b_logos_logo_carousel_item" CASCADE;
  DROP TABLE "payload"."pages_b_logos" CASCADE;
  DROP TABLE "payload"."pages_blocks_tabs_items" CASCADE;
  DROP TABLE "payload"."pages_blocks_tabs" CASCADE;
  DROP TABLE "payload"."pages_b_page_sec" CASCADE;
  DROP TABLE "payload"."about_secs_items" CASCADE;
  DROP TABLE "payload"."about_secs" CASCADE;
  DROP TABLE "payload"."pages_article_listing" CASCADE;
  DROP TABLE "payload"."pages_b_content_sec" CASCADE;
  DROP TABLE "payload"."pages_b_detailed_card_best_for_tags" CASCADE;
  DROP TABLE "payload"."pages_b_pros_cons_pros" CASCADE;
  DROP TABLE "payload"."pages_b_pros_cons_cons" CASCADE;
  DROP TABLE "payload"."pages_b_pros_cons" CASCADE;
  DROP TABLE "payload"."pages_b_detailed_card" CASCADE;
  DROP TABLE "payload"."pages_b_small_card" CASCADE;
  DROP TABLE "payload"."pages_b_comparison_card" CASCADE;
  DROP TABLE "payload"."pages_b_map_card" CASCADE;
  DROP TABLE "payload"."pages_b_reviews_card" CASCADE;
  DROP TABLE "payload"."pages_b_short_card" CASCADE;
  DROP TABLE "payload"."pages_b_small_card_grid" CASCADE;
  DROP TABLE "payload"."pages_b_carrier_cards" CASCADE;
  DROP TABLE "payload"."pages_blocks_sources" CASCADE;
  DROP TABLE "payload"."pages_content_sections" CASCADE;
  DROP TABLE "payload"."pages_tags" CASCADE;
  DROP TABLE "payload"."pages" CASCADE;
  DROP TABLE "payload"."pages_texts" CASCADE;
  DROP TABLE "payload"."pages_rels" CASCADE;
  DROP TABLE "payload"."_pages_v_version_hero_section_form" CASCADE;
  DROP TABLE "payload"."_pages_v_blocks_button" CASCADE;
  DROP TABLE "payload"."_pages_v_version_hero_section_hero_highlights" CASCADE;
  DROP TABLE "payload"."_pages_v_version_breadcrumbs_items" CASCADE;
  DROP TABLE "payload"."__pages_v_b_home_hero_v" CASCADE;
  DROP TABLE "payload"."__pages_v_b_logos_v_logo_carousel_item" CASCADE;
  DROP TABLE "payload"."__pages_v_b_logos_v" CASCADE;
  DROP TABLE "payload"."_pages_v_blocks_tabs_items" CASCADE;
  DROP TABLE "payload"."_pages_v_blocks_tabs" CASCADE;
  DROP TABLE "payload"."__pages_v_b_page_sec_v" CASCADE;
  DROP TABLE "payload"."_about_secs_items_v" CASCADE;
  DROP TABLE "payload"."_about_secs_v" CASCADE;
  DROP TABLE "payload"."_pages_v_version_article_listing" CASCADE;
  DROP TABLE "payload"."__pages_v_b_content_sec_v" CASCADE;
  DROP TABLE "payload"."__pages_v_b_detailed_card_v_best_for_tags" CASCADE;
  DROP TABLE "payload"."__pages_v_b_pros_cons_v_pros" CASCADE;
  DROP TABLE "payload"."__pages_v_b_pros_cons_v_cons" CASCADE;
  DROP TABLE "payload"."__pages_v_b_pros_cons_v" CASCADE;
  DROP TABLE "payload"."__pages_v_b_detailed_card_v" CASCADE;
  DROP TABLE "payload"."__pages_v_b_small_card_v" CASCADE;
  DROP TABLE "payload"."__pages_v_b_comparison_card_v" CASCADE;
  DROP TABLE "payload"."__pages_v_b_map_card_v" CASCADE;
  DROP TABLE "payload"."__pages_v_b_reviews_card_v" CASCADE;
  DROP TABLE "payload"."__pages_v_b_short_card_v" CASCADE;
  DROP TABLE "payload"."__pages_v_b_small_card_grid_v" CASCADE;
  DROP TABLE "payload"."__pages_v_b_carrier_cards_v" CASCADE;
  DROP TABLE "payload"."_pages_v_blocks_sources" CASCADE;
  DROP TABLE "payload"."_pages_v_version_content_sections" CASCADE;
  DROP TABLE "payload"."_pages_v_version_tags" CASCADE;
  DROP TABLE "payload"."_pages_v" CASCADE;
  DROP TABLE "payload"."_pages_v_texts" CASCADE;
  DROP TABLE "payload"."_pages_v_rels" CASCADE;
  DROP TABLE "payload"."folders" CASCADE;
  DROP TABLE "payload"."authors" CASCADE;
  DROP TABLE "payload"."authors_rels" CASCADE;
  DROP TABLE "payload"."_authors_v" CASCADE;
  DROP TABLE "payload"."_authors_v_rels" CASCADE;
  DROP TABLE "payload"."media" CASCADE;
  DROP TABLE "payload"."nav_mega_cols_links" CASCADE;
  DROP TABLE "payload"."nav_mega_cols" CASCADE;
  DROP TABLE "payload"."nav_mega_promo" CASCADE;
  DROP TABLE "payload"."nav_mega" CASCADE;
  DROP TABLE "payload"."nav_menu" CASCADE;
  DROP TABLE "payload"."nav_footer_cols_links" CASCADE;
  DROP TABLE "payload"."nav_footer_cols" CASCADE;
  DROP TABLE "payload"."nav_footer_legal" CASCADE;
  DROP TABLE "payload"."org_contacts" CASCADE;
  DROP TABLE "payload"."org_founders" CASCADE;
  DROP TABLE "payload"."org_same_as" CASCADE;
  DROP TABLE "payload"."site_settings" CASCADE;
  DROP TABLE "payload"."site_settings_rels" CASCADE;
  DROP TABLE "payload"."_nav_mega_cols_links_v" CASCADE;
  DROP TABLE "payload"."_nav_mega_cols_v" CASCADE;
  DROP TABLE "payload"."_nav_mega_promo_v" CASCADE;
  DROP TABLE "payload"."_nav_mega_v" CASCADE;
  DROP TABLE "payload"."_nav_menu_v" CASCADE;
  DROP TABLE "payload"."_nav_footer_cols_links_v" CASCADE;
  DROP TABLE "payload"."_nav_footer_cols_v" CASCADE;
  DROP TABLE "payload"."_nav_footer_legal_v" CASCADE;
  DROP TABLE "payload"."_org_contacts_v" CASCADE;
  DROP TABLE "payload"."_org_founders_v" CASCADE;
  DROP TABLE "payload"."_org_same_as_v" CASCADE;
  DROP TABLE "payload"."_site_settings_v" CASCADE;
  DROP TABLE "payload"."_site_settings_v_rels" CASCADE;
  DROP TABLE "payload"."redirects" CASCADE;
  DROP TABLE "payload"."sites_domains" CASCADE;
  DROP TABLE "payload"."sites" CASCADE;
  DROP TABLE "payload"."users_sites" CASCADE;
  ALTER TABLE "payload"."payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_pages_fk";
  
  ALTER TABLE "payload"."payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_folders_fk";
  
  ALTER TABLE "payload"."payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_authors_fk";
  
  ALTER TABLE "payload"."payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_media_fk";
  
  ALTER TABLE "payload"."payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_site_settings_fk";
  
  ALTER TABLE "payload"."payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_redirects_fk";
  
  ALTER TABLE "payload"."payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_sites_fk";
  
  DROP INDEX "payload"."payload_locked_documents_rels_pages_id_idx";
  DROP INDEX "payload"."payload_locked_documents_rels_folders_id_idx";
  DROP INDEX "payload"."payload_locked_documents_rels_authors_id_idx";
  DROP INDEX "payload"."payload_locked_documents_rels_media_id_idx";
  DROP INDEX "payload"."payload_locked_documents_rels_site_settings_id_idx";
  DROP INDEX "payload"."payload_locked_documents_rels_redirects_id_idx";
  DROP INDEX "payload"."payload_locked_documents_rels_sites_id_idx";
  ALTER TABLE "payload"."users" DROP COLUMN "role";
  ALTER TABLE "payload"."payload_locked_documents_rels" DROP COLUMN "pages_id";
  ALTER TABLE "payload"."payload_locked_documents_rels" DROP COLUMN "folders_id";
  ALTER TABLE "payload"."payload_locked_documents_rels" DROP COLUMN "authors_id";
  ALTER TABLE "payload"."payload_locked_documents_rels" DROP COLUMN "media_id";
  ALTER TABLE "payload"."payload_locked_documents_rels" DROP COLUMN "site_settings_id";
  ALTER TABLE "payload"."payload_locked_documents_rels" DROP COLUMN "redirects_id";
  ALTER TABLE "payload"."payload_locked_documents_rels" DROP COLUMN "sites_id";
  DROP TYPE "payload"."enum_pages_blocks_button_button_url_type";
  DROP TYPE "payload"."enum_pages_blocks_button_variant";
  DROP TYPE "payload"."enum_pages_blocks_button_button_width";
  DROP TYPE "payload"."enum_pages_breadcrumbs_items_link_type";
  DROP TYPE "payload"."enum_pages_b_logos_vertical";
  DROP TYPE "payload"."enum_pages_b_page_sec_bg_color";
  DROP TYPE "payload"."enum_pages_b_page_sec_padding";
  DROP TYPE "payload"."enum_about_secs_items_headline_size";
  DROP TYPE "payload"."enum_about_secs_items_text_align";
  DROP TYPE "payload"."enum_about_secs_type";
  DROP TYPE "payload"."enum_about_secs_layout";
  DROP TYPE "payload"."enum_about_secs_bg_color";
  DROP TYPE "payload"."enum_pages_article_listing_layout";
  DROP TYPE "payload"."enum_pages_b_detailed_card_carrier_config_vertical";
  DROP TYPE "payload"."enum_pages_b_small_card_carrier_name_vertical";
  DROP TYPE "payload"."enum_pages_b_small_card_button_u_r_l_type";
  DROP TYPE "payload"."enum_pages_b_comparison_card_comparsion_items_vertical";
  DROP TYPE "payload"."enum_pages_b_map_card_carrier_config_vertical";
  DROP TYPE "payload"."enum_pages_b_reviews_card_carrier_config_vertical";
  DROP TYPE "payload"."enum_pages_b_short_card_carrier_config_vertical";
  DROP TYPE "payload"."enum_pages_content_sections_bg_color";
  DROP TYPE "payload"."enum_pages_content_sections_padding";
  DROP TYPE "payload"."enum_pages_template";
  DROP TYPE "payload"."enum_pages_source";
  DROP TYPE "payload"."enum_pages_hero_section_hero_type";
  DROP TYPE "payload"."enum_pages_hero_section_hero_style";
  DROP TYPE "payload"."enum_pages_hero_section_cta_type";
  DROP TYPE "payload"."enum_pages_breadcrumbs_position";
  DROP TYPE "payload"."enum_pages_product_type";
  DROP TYPE "payload"."enum_pages_layout";
  DROP TYPE "payload"."enum_pages_related_mode";
  DROP TYPE "payload"."enum_pages_related_card_layout";
  DROP TYPE "payload"."enum_pages_status";
  DROP TYPE "payload"."enum__pages_v_blocks_button_button_url_type";
  DROP TYPE "payload"."enum__pages_v_blocks_button_variant";
  DROP TYPE "payload"."enum__pages_v_blocks_button_button_width";
  DROP TYPE "payload"."enum__pages_v_version_breadcrumbs_items_link_type";
  DROP TYPE "payload"."enum___pages_v_b_logos_v_vertical";
  DROP TYPE "payload"."enum___pages_v_b_page_sec_v_bg_color";
  DROP TYPE "payload"."enum___pages_v_b_page_sec_v_padding";
  DROP TYPE "payload"."enum__about_secs_items_v_headline_size";
  DROP TYPE "payload"."enum__about_secs_items_v_text_align";
  DROP TYPE "payload"."enum__about_secs_v_type";
  DROP TYPE "payload"."enum__about_secs_v_layout";
  DROP TYPE "payload"."enum__about_secs_v_bg_color";
  DROP TYPE "payload"."enum__pages_v_version_article_listing_layout";
  DROP TYPE "payload"."enum___pages_v_b_detailed_card_v_carrier_config_vertical";
  DROP TYPE "payload"."enum___pages_v_b_small_card_v_carrier_name_vertical";
  DROP TYPE "payload"."enum___pages_v_b_small_card_v_button_u_r_l_type";
  DROP TYPE "payload"."enum___pages_v_b_comparison_card_v_comparsion_items_vertical";
  DROP TYPE "payload"."enum___pages_v_b_map_card_v_carrier_config_vertical";
  DROP TYPE "payload"."enum___pages_v_b_reviews_card_v_carrier_config_vertical";
  DROP TYPE "payload"."enum___pages_v_b_short_card_v_carrier_config_vertical";
  DROP TYPE "payload"."enum__pages_v_version_content_sections_bg_color";
  DROP TYPE "payload"."enum__pages_v_version_content_sections_padding";
  DROP TYPE "payload"."enum__pages_v_version_template";
  DROP TYPE "payload"."enum__pages_v_version_source";
  DROP TYPE "payload"."enum__pages_v_version_hero_section_hero_type";
  DROP TYPE "payload"."enum__pages_v_version_hero_section_hero_style";
  DROP TYPE "payload"."enum__pages_v_version_hero_section_cta_type";
  DROP TYPE "payload"."enum__pages_v_version_breadcrumbs_position";
  DROP TYPE "payload"."enum__pages_v_version_product_type";
  DROP TYPE "payload"."enum__pages_v_version_layout";
  DROP TYPE "payload"."enum__pages_v_version_related_mode";
  DROP TYPE "payload"."enum__pages_v_version_related_card_layout";
  DROP TYPE "payload"."enum__pages_v_version_status";
  DROP TYPE "payload"."enum_authors_source";
  DROP TYPE "payload"."enum_authors_linked_in_u_r_l_type";
  DROP TYPE "payload"."enum_authors_twitter_u_r_l_type";
  DROP TYPE "payload"."enum_authors_related_article_layout";
  DROP TYPE "payload"."enum_authors_status";
  DROP TYPE "payload"."enum__authors_v_version_source";
  DROP TYPE "payload"."enum__authors_v_version_linked_in_u_r_l_type";
  DROP TYPE "payload"."enum__authors_v_version_twitter_u_r_l_type";
  DROP TYPE "payload"."enum__authors_v_version_related_article_layout";
  DROP TYPE "payload"."enum__authors_v_version_status";
  DROP TYPE "payload"."enum_nav_mega_cols_links_link_type";
  DROP TYPE "payload"."enum_nav_mega_promo_cta_link_type";
  DROP TYPE "payload"."enum_nav_menu_link_type";
  DROP TYPE "payload"."enum_nav_footer_cols_links_link_type";
  DROP TYPE "payload"."enum_nav_footer_legal_link_type";
  DROP TYPE "payload"."enum_site_settings_status";
  DROP TYPE "payload"."enum__nav_mega_cols_links_v_link_type";
  DROP TYPE "payload"."enum__nav_mega_promo_v_cta_link_type";
  DROP TYPE "payload"."enum__nav_menu_v_link_type";
  DROP TYPE "payload"."enum__nav_footer_cols_links_v_link_type";
  DROP TYPE "payload"."enum__nav_footer_legal_v_link_type";
  DROP TYPE "payload"."enum__site_settings_v_version_status";
  DROP TYPE "payload"."enum_redirects_type";
  DROP TYPE "payload"."enum_redirects_source";
  DROP TYPE "payload"."enum_sites_status";
  DROP TYPE "payload"."enum_users_sites_role";
  DROP TYPE "payload"."enum_users_role";`);
}
