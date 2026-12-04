import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_pages_blocks_button_button_url_type" AS ENUM('reference', 'custom');
  CREATE TYPE "public"."enum_pages_blocks_button_variant" AS ENUM('primary', 'secondary');
  CREATE TYPE "public"."enum_pages_blocks_button_button_width" AS ENUM('auto', 'full', 'cta');
  CREATE TYPE "public"."enum_pages_breadcrumbs_items_link_type" AS ENUM('reference', 'custom');
  CREATE TYPE "public"."enum_pages_b_logos_vertical" AS ENUM('auto', 'home', 'life', 'health', 'pet', 'renters', 'medicare');
  CREATE TYPE "public"."enum_pages_b_page_sec_bg_color" AS ENUM('dark', 'medium', 'light');
  CREATE TYPE "public"."enum_pages_b_page_sec_padding" AS ENUM('none', 'small', 'medium', 'large', 'regular');
  CREATE TYPE "public"."enum_about_secs_items_headline_size" AS ENUM('headingXL', 'headingMD');
  CREATE TYPE "public"."enum_about_secs_items_text_align" AS ENUM('left', 'center', 'right');
  CREATE TYPE "public"."enum_about_secs_type" AS ENUM('row', 'col');
  CREATE TYPE "public"."enum_about_secs_layout" AS ENUM('1', '2');
  CREATE TYPE "public"."enum_about_secs_bg_color" AS ENUM('dark', 'medium', 'light');
  CREATE TYPE "public"."enum_pages_article_listing_layout" AS ENUM('featured', 'grid', 'list');
  CREATE TYPE "public"."enum_pages_page_type" AS ENUM('home', 'about', 'blog', 'archive');
  CREATE TYPE "public"."enum_pages_hero_section_hero_type" AS ENUM('hero-1', 'hero-2', 'hero-3', 'hero-4');
  CREATE TYPE "public"."enum_pages_hero_section_hero_style" AS ENUM('dark', 'light');
  CREATE TYPE "public"."enum_pages_hero_section_cta_type" AS ENUM('zipform', 'link', 'none');
  CREATE TYPE "public"."enum_pages_breadcrumbs_position" AS ENUM('hero', 'footer', 'both');
  CREATE TYPE "public"."enum_pages_layout" AS ENUM('fixed-width');
  CREATE TYPE "public"."enum_pages_product_type" AS ENUM('car', 'pet', 'home', 'health', 'renters', 'life', 'medicare');
  CREATE TYPE "public"."enum_pages_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__pages_v_blocks_button_button_url_type" AS ENUM('reference', 'custom');
  CREATE TYPE "public"."enum__pages_v_blocks_button_variant" AS ENUM('primary', 'secondary');
  CREATE TYPE "public"."enum__pages_v_blocks_button_button_width" AS ENUM('auto', 'full', 'cta');
  CREATE TYPE "public"."enum__pages_v_version_breadcrumbs_items_link_type" AS ENUM('reference', 'custom');
  CREATE TYPE "public"."enum___pages_v_b_logos_v_vertical" AS ENUM('auto', 'home', 'life', 'health', 'pet', 'renters', 'medicare');
  CREATE TYPE "public"."enum___pages_v_b_page_sec_v_bg_color" AS ENUM('dark', 'medium', 'light');
  CREATE TYPE "public"."enum___pages_v_b_page_sec_v_padding" AS ENUM('none', 'small', 'medium', 'large', 'regular');
  CREATE TYPE "public"."enum__about_secs_items_v_headline_size" AS ENUM('headingXL', 'headingMD');
  CREATE TYPE "public"."enum__about_secs_items_v_text_align" AS ENUM('left', 'center', 'right');
  CREATE TYPE "public"."enum__about_secs_v_type" AS ENUM('row', 'col');
  CREATE TYPE "public"."enum__about_secs_v_layout" AS ENUM('1', '2');
  CREATE TYPE "public"."enum__about_secs_v_bg_color" AS ENUM('dark', 'medium', 'light');
  CREATE TYPE "public"."enum__pages_v_version_article_listing_layout" AS ENUM('featured', 'grid', 'list');
  CREATE TYPE "public"."enum__pages_v_version_page_type" AS ENUM('home', 'about', 'blog', 'archive');
  CREATE TYPE "public"."enum__pages_v_version_hero_section_hero_type" AS ENUM('hero-1', 'hero-2', 'hero-3', 'hero-4');
  CREATE TYPE "public"."enum__pages_v_version_hero_section_hero_style" AS ENUM('dark', 'light');
  CREATE TYPE "public"."enum__pages_v_version_hero_section_cta_type" AS ENUM('zipform', 'link', 'none');
  CREATE TYPE "public"."enum__pages_v_version_breadcrumbs_position" AS ENUM('hero', 'footer', 'both');
  CREATE TYPE "public"."enum__pages_v_version_layout" AS ENUM('fixed-width');
  CREATE TYPE "public"."enum__pages_v_version_product_type" AS ENUM('car', 'pet', 'home', 'health', 'renters', 'life', 'medicare');
  CREATE TYPE "public"."enum__pages_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_insurance_pages_blocks_button_button_url_type" AS ENUM('reference', 'custom');
  CREATE TYPE "public"."enum_insurance_pages_blocks_button_variant" AS ENUM('primary', 'secondary');
  CREATE TYPE "public"."enum_insurance_pages_blocks_button_button_width" AS ENUM('auto', 'full', 'cta');
  CREATE TYPE "public"."enum_insurance_pages_breadcrumbs_items_link_type" AS ENUM('reference', 'custom');
  CREATE TYPE "public"."enum_insurance_pages_b_logos_vertical" AS ENUM('auto', 'home', 'life', 'health', 'pet', 'renters', 'medicare');
  CREATE TYPE "public"."enum_insurance_pages_b_page_sec_bg_color" AS ENUM('dark', 'medium', 'light');
  CREATE TYPE "public"."enum_insurance_pages_b_page_sec_padding" AS ENUM('none', 'small', 'medium', 'large', 'regular');
  CREATE TYPE "public"."enum_insurance_pages_b_detailed_card_carrier_config_vertical" AS ENUM('auto', 'home', 'life', 'health', 'pet', 'renters', 'medicare');
  CREATE TYPE "public"."enum_insurance_pages_b_small_card_carrier_name_vertical" AS ENUM('auto', 'home', 'life', 'health', 'pet', 'renters', 'medicare');
  CREATE TYPE "public"."enum_insurance_pages_b_small_card_button_u_r_l_type" AS ENUM('reference', 'custom');
  CREATE TYPE "public"."enum_insurance_pages_b_comparison_card_comparsion_items__t8vhgs" AS ENUM('auto', 'home', 'life', 'health', 'pet', 'renters', 'medicare');
  CREATE TYPE "public"."enum_insurance_pages_b_map_card_carrier_config_vertical" AS ENUM('auto', 'home', 'life', 'health', 'pet', 'renters', 'medicare');
  CREATE TYPE "public"."enum_insurance_pages_b_reviews_card_carrier_config_vertical" AS ENUM('auto', 'home', 'life', 'health', 'pet', 'renters', 'medicare');
  CREATE TYPE "public"."enum_insurance_pages_b_short_card_carrier_config_vertical" AS ENUM('auto', 'home', 'life', 'health', 'pet', 'renters', 'medicare');
  CREATE TYPE "public"."enum_insurance_pages_content_sections_bg_color" AS ENUM('dark', 'medium', 'light');
  CREATE TYPE "public"."enum_insurance_pages_content_sections_padding" AS ENUM('none', 'small', 'medium', 'large', 'regular');
  CREATE TYPE "public"."enum_insurance_pages_hero_section_hero_type" AS ENUM('hero-1', 'hero-2', 'hero-3', 'hero-4');
  CREATE TYPE "public"."enum_insurance_pages_hero_section_hero_style" AS ENUM('dark', 'light');
  CREATE TYPE "public"."enum_insurance_pages_hero_section_cta_type" AS ENUM('zipform', 'link', 'none');
  CREATE TYPE "public"."enum_insurance_pages_breadcrumbs_position" AS ENUM('hero', 'footer', 'both');
  CREATE TYPE "public"."enum_insurance_pages_product_type" AS ENUM('car', 'pet', 'home', 'health', 'renters', 'life', 'medicare');
  CREATE TYPE "public"."enum_insurance_pages_layout" AS ENUM('fixed-width');
  CREATE TYPE "public"."enum_insurance_pages_page_type" AS ENUM('insurance');
  CREATE TYPE "public"."enum_insurance_pages_related_mode" AS ENUM('auto', 'manual');
  CREATE TYPE "public"."enum_insurance_pages_related_card_layout" AS ENUM('list', 'grid');
  CREATE TYPE "public"."enum_insurance_pages_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__insurance_pages_v_blocks_button_button_url_type" AS ENUM('reference', 'custom');
  CREATE TYPE "public"."enum__insurance_pages_v_blocks_button_variant" AS ENUM('primary', 'secondary');
  CREATE TYPE "public"."enum__insurance_pages_v_blocks_button_button_width" AS ENUM('auto', 'full', 'cta');
  CREATE TYPE "public"."enum__insurance_pages_v_version_breadcrumbs_items_link_type" AS ENUM('reference', 'custom');
  CREATE TYPE "public"."enum___insurance_pages_v_b_logos_v_vertical" AS ENUM('auto', 'home', 'life', 'health', 'pet', 'renters', 'medicare');
  CREATE TYPE "public"."enum___insurance_pages_v_b_page_sec_v_bg_color" AS ENUM('dark', 'medium', 'light');
  CREATE TYPE "public"."enum___insurance_pages_v_b_page_sec_v_padding" AS ENUM('none', 'small', 'medium', 'large', 'regular');
  CREATE TYPE "public"."enum___insurance_pages_v_b_detailed_card_v_carrier_conf_1lmackm" AS ENUM('auto', 'home', 'life', 'health', 'pet', 'renters', 'medicare');
  CREATE TYPE "public"."enum___insurance_pages_v_b_small_card_v_carrier_name_vertical" AS ENUM('auto', 'home', 'life', 'health', 'pet', 'renters', 'medicare');
  CREATE TYPE "public"."enum___insurance_pages_v_b_small_card_v_button_u_r_l_type" AS ENUM('reference', 'custom');
  CREATE TYPE "public"."enum___insurance_pages_v_b_comparison_card_v_comparsion__rzhsoy" AS ENUM('auto', 'home', 'life', 'health', 'pet', 'renters', 'medicare');
  CREATE TYPE "public"."enum___insurance_pages_v_b_map_card_v_carrier_config_vertical" AS ENUM('auto', 'home', 'life', 'health', 'pet', 'renters', 'medicare');
  CREATE TYPE "public"."enum___insurance_pages_v_b_reviews_card_v_carrier_confi_1ghmp8v" AS ENUM('auto', 'home', 'life', 'health', 'pet', 'renters', 'medicare');
  CREATE TYPE "public"."enum___insurance_pages_v_b_short_card_v_carrier_config_vertical" AS ENUM('auto', 'home', 'life', 'health', 'pet', 'renters', 'medicare');
  CREATE TYPE "public"."enum__insurance_pages_v_version_content_sections_bg_color" AS ENUM('dark', 'medium', 'light');
  CREATE TYPE "public"."enum__insurance_pages_v_version_content_sections_padding" AS ENUM('none', 'small', 'medium', 'large', 'regular');
  CREATE TYPE "public"."enum__insurance_pages_v_version_hero_section_hero_type" AS ENUM('hero-1', 'hero-2', 'hero-3', 'hero-4');
  CREATE TYPE "public"."enum__insurance_pages_v_version_hero_section_hero_style" AS ENUM('dark', 'light');
  CREATE TYPE "public"."enum__insurance_pages_v_version_hero_section_cta_type" AS ENUM('zipform', 'link', 'none');
  CREATE TYPE "public"."enum__insurance_pages_v_version_breadcrumbs_position" AS ENUM('hero', 'footer', 'both');
  CREATE TYPE "public"."enum__insurance_pages_v_version_product_type" AS ENUM('car', 'pet', 'home', 'health', 'renters', 'life', 'medicare');
  CREATE TYPE "public"."enum__insurance_pages_v_version_layout" AS ENUM('fixed-width');
  CREATE TYPE "public"."enum__insurance_pages_v_version_page_type" AS ENUM('insurance');
  CREATE TYPE "public"."enum__insurance_pages_v_version_related_mode" AS ENUM('auto', 'manual');
  CREATE TYPE "public"."enum__insurance_pages_v_version_related_card_layout" AS ENUM('list', 'grid');
  CREATE TYPE "public"."enum__insurance_pages_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_carrier_pages_blocks_button_button_url_type" AS ENUM('reference', 'custom');
  CREATE TYPE "public"."enum_carrier_pages_blocks_button_variant" AS ENUM('primary', 'secondary');
  CREATE TYPE "public"."enum_carrier_pages_blocks_button_button_width" AS ENUM('auto', 'full', 'cta');
  CREATE TYPE "public"."enum_carrier_pages_breadcrumbs_items_link_type" AS ENUM('reference', 'custom');
  CREATE TYPE "public"."enum_carrier_pages_b_logos_vertical" AS ENUM('auto', 'home', 'life', 'health', 'pet', 'renters', 'medicare');
  CREATE TYPE "public"."enum_carrier_pages_b_page_sec_bg_color" AS ENUM('dark', 'medium', 'light');
  CREATE TYPE "public"."enum_carrier_pages_b_page_sec_padding" AS ENUM('none', 'small', 'medium', 'large', 'regular');
  CREATE TYPE "public"."enum_carrier_pages_b_detailed_card_carrier_config_vertical" AS ENUM('auto', 'home', 'life', 'health', 'pet', 'renters', 'medicare');
  CREATE TYPE "public"."enum_carrier_pages_b_small_card_carrier_name_vertical" AS ENUM('auto', 'home', 'life', 'health', 'pet', 'renters', 'medicare');
  CREATE TYPE "public"."enum_carrier_pages_b_small_card_button_u_r_l_type" AS ENUM('reference', 'custom');
  CREATE TYPE "public"."enum_carrier_pages_b_comparison_card_comparsion_items_vertical" AS ENUM('auto', 'home', 'life', 'health', 'pet', 'renters', 'medicare');
  CREATE TYPE "public"."enum_carrier_pages_b_map_card_carrier_config_vertical" AS ENUM('auto', 'home', 'life', 'health', 'pet', 'renters', 'medicare');
  CREATE TYPE "public"."enum_carrier_pages_b_reviews_card_carrier_config_vertical" AS ENUM('auto', 'home', 'life', 'health', 'pet', 'renters', 'medicare');
  CREATE TYPE "public"."enum_carrier_pages_b_short_card_carrier_config_vertical" AS ENUM('auto', 'home', 'life', 'health', 'pet', 'renters', 'medicare');
  CREATE TYPE "public"."enum_carrier_pages_content_sections_bg_color" AS ENUM('dark', 'medium', 'light');
  CREATE TYPE "public"."enum_carrier_pages_content_sections_padding" AS ENUM('none', 'small', 'medium', 'large', 'regular');
  CREATE TYPE "public"."enum_carrier_pages_hero_section_hero_type" AS ENUM('hero-1', 'hero-2', 'hero-3', 'hero-4');
  CREATE TYPE "public"."enum_carrier_pages_hero_section_hero_style" AS ENUM('dark', 'light');
  CREATE TYPE "public"."enum_carrier_pages_hero_section_cta_type" AS ENUM('zipform', 'link', 'none');
  CREATE TYPE "public"."enum_carrier_pages_breadcrumbs_position" AS ENUM('hero', 'footer', 'both');
  CREATE TYPE "public"."enum_carrier_pages_product_type" AS ENUM('car', 'pet', 'home', 'health', 'renters', 'life', 'medicare');
  CREATE TYPE "public"."enum_carrier_pages_layout" AS ENUM('fixed-width');
  CREATE TYPE "public"."enum_carrier_pages_page_type" AS ENUM('insurance');
  CREATE TYPE "public"."enum_carrier_pages_related_mode" AS ENUM('auto', 'manual');
  CREATE TYPE "public"."enum_carrier_pages_related_card_layout" AS ENUM('list', 'grid');
  CREATE TYPE "public"."enum_carrier_pages_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__carrier_pages_v_blocks_button_button_url_type" AS ENUM('reference', 'custom');
  CREATE TYPE "public"."enum__carrier_pages_v_blocks_button_variant" AS ENUM('primary', 'secondary');
  CREATE TYPE "public"."enum__carrier_pages_v_blocks_button_button_width" AS ENUM('auto', 'full', 'cta');
  CREATE TYPE "public"."enum__carrier_pages_v_version_breadcrumbs_items_link_type" AS ENUM('reference', 'custom');
  CREATE TYPE "public"."enum___carrier_pages_v_b_logos_v_vertical" AS ENUM('auto', 'home', 'life', 'health', 'pet', 'renters', 'medicare');
  CREATE TYPE "public"."enum___carrier_pages_v_b_page_sec_v_bg_color" AS ENUM('dark', 'medium', 'light');
  CREATE TYPE "public"."enum___carrier_pages_v_b_page_sec_v_padding" AS ENUM('none', 'small', 'medium', 'large', 'regular');
  CREATE TYPE "public"."enum___carrier_pages_v_b_detailed_card_v_carrier_config__6u8v76" AS ENUM('auto', 'home', 'life', 'health', 'pet', 'renters', 'medicare');
  CREATE TYPE "public"."enum___carrier_pages_v_b_small_card_v_carrier_name_vertical" AS ENUM('auto', 'home', 'life', 'health', 'pet', 'renters', 'medicare');
  CREATE TYPE "public"."enum___carrier_pages_v_b_small_card_v_button_u_r_l_type" AS ENUM('reference', 'custom');
  CREATE TYPE "public"."enum___carrier_pages_v_b_comparison_card_v_comparsion_it_iyqzpa" AS ENUM('auto', 'home', 'life', 'health', 'pet', 'renters', 'medicare');
  CREATE TYPE "public"."enum___carrier_pages_v_b_map_card_v_carrier_config_vertical" AS ENUM('auto', 'home', 'life', 'health', 'pet', 'renters', 'medicare');
  CREATE TYPE "public"."enum___carrier_pages_v_b_reviews_card_v_carrier_config_vertical" AS ENUM('auto', 'home', 'life', 'health', 'pet', 'renters', 'medicare');
  CREATE TYPE "public"."enum___carrier_pages_v_b_short_card_v_carrier_config_vertical" AS ENUM('auto', 'home', 'life', 'health', 'pet', 'renters', 'medicare');
  CREATE TYPE "public"."enum__carrier_pages_v_version_content_sections_bg_color" AS ENUM('dark', 'medium', 'light');
  CREATE TYPE "public"."enum__carrier_pages_v_version_content_sections_padding" AS ENUM('none', 'small', 'medium', 'large', 'regular');
  CREATE TYPE "public"."enum__carrier_pages_v_version_hero_section_hero_type" AS ENUM('hero-1', 'hero-2', 'hero-3', 'hero-4');
  CREATE TYPE "public"."enum__carrier_pages_v_version_hero_section_hero_style" AS ENUM('dark', 'light');
  CREATE TYPE "public"."enum__carrier_pages_v_version_hero_section_cta_type" AS ENUM('zipform', 'link', 'none');
  CREATE TYPE "public"."enum__carrier_pages_v_version_breadcrumbs_position" AS ENUM('hero', 'footer', 'both');
  CREATE TYPE "public"."enum__carrier_pages_v_version_product_type" AS ENUM('car', 'pet', 'home', 'health', 'renters', 'life', 'medicare');
  CREATE TYPE "public"."enum__carrier_pages_v_version_layout" AS ENUM('fixed-width');
  CREATE TYPE "public"."enum__carrier_pages_v_version_page_type" AS ENUM('insurance');
  CREATE TYPE "public"."enum__carrier_pages_v_version_related_mode" AS ENUM('auto', 'manual');
  CREATE TYPE "public"."enum__carrier_pages_v_version_related_card_layout" AS ENUM('list', 'grid');
  CREATE TYPE "public"."enum__carrier_pages_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_legal_pages_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__legal_pages_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_authors_linked_in_u_r_l_type" AS ENUM('reference', 'custom');
  CREATE TYPE "public"."enum_authors_twitter_u_r_l_type" AS ENUM('reference', 'custom');
  CREATE TYPE "public"."enum_authors_related_article_layout" AS ENUM('list', 'grid');
  CREATE TYPE "public"."enum_authors_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__authors_v_version_linked_in_u_r_l_type" AS ENUM('reference', 'custom');
  CREATE TYPE "public"."enum__authors_v_version_twitter_u_r_l_type" AS ENUM('reference', 'custom');
  CREATE TYPE "public"."enum__authors_v_version_related_article_layout" AS ENUM('list', 'grid');
  CREATE TYPE "public"."enum__authors_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_users_role" AS ENUM('admin', 'editor');
  CREATE TYPE "public"."enum_nav_mega_cols_links_link_type" AS ENUM('reference', 'custom');
  CREATE TYPE "public"."enum_nav_mega_promo_cta_link_type" AS ENUM('reference', 'custom');
  CREATE TYPE "public"."enum_nav_menu_link_type" AS ENUM('reference', 'custom');
  CREATE TYPE "public"."enum_nav_footer_cols_links_link_type" AS ENUM('reference', 'custom');
  CREATE TYPE "public"."enum_nav_footer_legal_link_type" AS ENUM('reference', 'custom');
  CREATE TYPE "public"."enum_site_navigation_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__nav_mega_cols_links_v_link_type" AS ENUM('reference', 'custom');
  CREATE TYPE "public"."enum__nav_mega_promo_v_cta_link_type" AS ENUM('reference', 'custom');
  CREATE TYPE "public"."enum__nav_menu_v_link_type" AS ENUM('reference', 'custom');
  CREATE TYPE "public"."enum__nav_footer_cols_links_v_link_type" AS ENUM('reference', 'custom');
  CREATE TYPE "public"."enum__nav_footer_legal_v_link_type" AS ENUM('reference', 'custom');
  CREATE TYPE "public"."enum__site_navigation_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_site_schema_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__site_schema_v_version_status" AS ENUM('draft', 'published');
  CREATE TABLE "pages_hero_section_form" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"button_text" varchar,
  	"pass_query_string" boolean
  );
  
  CREATE TABLE "pages_blocks_button" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"button_text" varchar,
  	"button_url_type" "enum_pages_blocks_button_button_url_type" DEFAULT 'reference',
  	"button_url_new_tab" boolean,
  	"button_url_url" varchar,
  	"button_url_anchor" varchar,
  	"variant" "enum_pages_blocks_button_variant",
  	"button_width" "enum_pages_blocks_button_button_width",
  	"block_name" varchar
  );
  
  CREATE TABLE "pages_hero_section_hero_highlights" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"icon_id" integer,
  	"text" varchar
  );
  
  CREATE TABLE "pages_breadcrumbs_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"link_type" "enum_pages_breadcrumbs_items_link_type" DEFAULT 'reference',
  	"link_new_tab" boolean,
  	"link_url" varchar,
  	"link_anchor" varchar
  );
  
  CREATE TABLE "pages_b_home_hero" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"subheading" varchar,
  	"image_id" integer,
  	"block_name" varchar
  );
  
  CREATE TABLE "pages_b_logos_logo_carousel_item" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"image_id" integer
  );
  
  CREATE TABLE "pages_b_logos" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"vertical" "enum_pages_b_logos_vertical",
  	"block_name" varchar
  );
  
  CREATE TABLE "pages_blocks_tabs_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"content" jsonb
  );
  
  CREATE TABLE "pages_blocks_tabs" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"default_tab" numeric,
  	"block_name" varchar
  );
  
  CREATE TABLE "pages_b_page_sec" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"bg_color" "enum_pages_b_page_sec_bg_color",
  	"padding" "enum_pages_b_page_sec_padding",
  	"paragraph" jsonb,
  	"block_name" varchar
  );
  
  CREATE TABLE "about_secs_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"headline" varchar,
  	"headline_size" "enum_about_secs_items_headline_size",
  	"text_align" "enum_about_secs_items_text_align",
  	"subheadline" jsonb,
  	"paragraph" jsonb,
  	"image_id" integer
  );
  
  CREATE TABLE "about_secs" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"type" "enum_about_secs_type",
  	"layout" "enum_about_secs_layout",
  	"bg_color" "enum_about_secs_bg_color"
  );
  
  CREATE TABLE "pages_article_listing" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"tag" varchar,
  	"layout" "enum_pages_article_listing_layout"
  );
  
  CREATE TABLE "pages" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar,
  	"parent_path" varchar,
  	"slug" varchar,
  	"full_slug" varchar,
  	"page_type" "enum_pages_page_type",
  	"hero_section_hero_type" "enum_pages_hero_section_hero_type",
  	"hero_section_hero_style" "enum_pages_hero_section_hero_style",
  	"hero_section_cta_type" "enum_pages_hero_section_cta_type",
  	"hero_section_heading" varchar,
  	"hero_section_subheading" varchar,
  	"hero_section_image_id" integer,
  	"hero_section_disclaimer" jsonb,
  	"hero_section_hero_author" boolean,
  	"hero_section_hero_breadcrumb" boolean,
  	"hero_section_hero_disclaimer" boolean,
  	"hero_section_hero_publish" boolean,
  	"breadcrumbs_disabled" boolean,
  	"breadcrumbs_position" "enum_pages_breadcrumbs_position",
  	"tag_archive_title" varchar,
  	"tag_archive_intro" varchar,
  	"tag_archive_tag" varchar,
  	"tag_archive_limit" numeric,
  	"layout" "enum_pages_layout" DEFAULT 'fixed-width',
  	"product_type" "enum_pages_product_type",
  	"meta_title" varchar,
  	"meta_description" varchar,
  	"seo_image_id" integer,
  	"prevent_index" boolean,
  	"first_published_at" timestamp(3) with time zone,
  	"published_at" timestamp(3) with time zone,
  	"storyblok_uuid" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_pages_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "pages_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"pages_id" integer,
  	"insurance_pages_id" integer,
  	"carrier_pages_id" integer,
  	"legal_pages_id" integer,
  	"authors_id" integer
  );
  
  CREATE TABLE "_pages_v_version_hero_section_form" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"button_text" varchar,
  	"pass_query_string" boolean,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_pages_v_blocks_button" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"button_text" varchar,
  	"button_url_type" "enum__pages_v_blocks_button_button_url_type" DEFAULT 'reference',
  	"button_url_new_tab" boolean,
  	"button_url_url" varchar,
  	"button_url_anchor" varchar,
  	"variant" "enum__pages_v_blocks_button_variant",
  	"button_width" "enum__pages_v_blocks_button_button_width",
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_pages_v_version_hero_section_hero_highlights" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"icon_id" integer,
  	"text" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_pages_v_version_breadcrumbs_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"link_type" "enum__pages_v_version_breadcrumbs_items_link_type" DEFAULT 'reference',
  	"link_new_tab" boolean,
  	"link_url" varchar,
  	"link_anchor" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "__pages_v_b_home_hero_v" (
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
  
  CREATE TABLE "__pages_v_b_logos_v_logo_carousel_item" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"image_id" integer,
  	"_uuid" varchar
  );
  
  CREATE TABLE "__pages_v_b_logos_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"vertical" "enum___pages_v_b_logos_v_vertical",
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_pages_v_blocks_tabs_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"content" jsonb,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_pages_v_blocks_tabs" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"default_tab" numeric,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "__pages_v_b_page_sec_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"bg_color" "enum___pages_v_b_page_sec_v_bg_color",
  	"padding" "enum___pages_v_b_page_sec_v_padding",
  	"paragraph" jsonb,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_about_secs_items_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"headline" varchar,
  	"headline_size" "enum__about_secs_items_v_headline_size",
  	"text_align" "enum__about_secs_items_v_text_align",
  	"subheadline" jsonb,
  	"paragraph" jsonb,
  	"image_id" integer,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_about_secs_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"type" "enum__about_secs_v_type",
  	"layout" "enum__about_secs_v_layout",
  	"bg_color" "enum__about_secs_v_bg_color",
  	"_uuid" varchar
  );
  
  CREATE TABLE "_pages_v_version_article_listing" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"tag" varchar,
  	"layout" "enum__pages_v_version_article_listing_layout",
  	"_uuid" varchar
  );
  
  CREATE TABLE "_pages_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_name" varchar,
  	"version_parent_path" varchar,
  	"version_slug" varchar,
  	"version_full_slug" varchar,
  	"version_page_type" "enum__pages_v_version_page_type",
  	"version_hero_section_hero_type" "enum__pages_v_version_hero_section_hero_type",
  	"version_hero_section_hero_style" "enum__pages_v_version_hero_section_hero_style",
  	"version_hero_section_cta_type" "enum__pages_v_version_hero_section_cta_type",
  	"version_hero_section_heading" varchar,
  	"version_hero_section_subheading" varchar,
  	"version_hero_section_image_id" integer,
  	"version_hero_section_disclaimer" jsonb,
  	"version_hero_section_hero_author" boolean,
  	"version_hero_section_hero_breadcrumb" boolean,
  	"version_hero_section_hero_disclaimer" boolean,
  	"version_hero_section_hero_publish" boolean,
  	"version_breadcrumbs_disabled" boolean,
  	"version_breadcrumbs_position" "enum__pages_v_version_breadcrumbs_position",
  	"version_tag_archive_title" varchar,
  	"version_tag_archive_intro" varchar,
  	"version_tag_archive_tag" varchar,
  	"version_tag_archive_limit" numeric,
  	"version_layout" "enum__pages_v_version_layout" DEFAULT 'fixed-width',
  	"version_product_type" "enum__pages_v_version_product_type",
  	"version_meta_title" varchar,
  	"version_meta_description" varchar,
  	"version_seo_image_id" integer,
  	"version_prevent_index" boolean,
  	"version_first_published_at" timestamp(3) with time zone,
  	"version_published_at" timestamp(3) with time zone,
  	"version_storyblok_uuid" varchar,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__pages_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean,
  	"autosave" boolean
  );
  
  CREATE TABLE "_pages_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"pages_id" integer,
  	"insurance_pages_id" integer,
  	"carrier_pages_id" integer,
  	"legal_pages_id" integer,
  	"authors_id" integer
  );
  
  CREATE TABLE "insurance_pages_hero_section_form" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"button_text" varchar,
  	"pass_query_string" boolean
  );
  
  CREATE TABLE "insurance_pages_blocks_button" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"button_text" varchar,
  	"button_url_type" "enum_insurance_pages_blocks_button_button_url_type" DEFAULT 'reference',
  	"button_url_new_tab" boolean,
  	"button_url_url" varchar,
  	"button_url_anchor" varchar,
  	"variant" "enum_insurance_pages_blocks_button_variant",
  	"button_width" "enum_insurance_pages_blocks_button_button_width",
  	"block_name" varchar
  );
  
  CREATE TABLE "insurance_pages_hero_section_hero_highlights" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"icon_id" integer,
  	"text" varchar
  );
  
  CREATE TABLE "insurance_pages_breadcrumbs_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"link_type" "enum_insurance_pages_breadcrumbs_items_link_type" DEFAULT 'reference',
  	"link_new_tab" boolean,
  	"link_url" varchar,
  	"link_anchor" varchar
  );
  
  CREATE TABLE "insurance_pages_b_logos_logo_carousel_item" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"image_id" integer
  );
  
  CREATE TABLE "insurance_pages_b_logos" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"vertical" "enum_insurance_pages_b_logos_vertical",
  	"block_name" varchar
  );
  
  CREATE TABLE "insurance_pages_blocks_tabs_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"content" jsonb
  );
  
  CREATE TABLE "insurance_pages_blocks_tabs" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"default_tab" numeric,
  	"block_name" varchar
  );
  
  CREATE TABLE "insurance_pages_b_page_sec" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"bg_color" "enum_insurance_pages_b_page_sec_bg_color",
  	"padding" "enum_insurance_pages_b_page_sec_padding",
  	"paragraph" jsonb,
  	"block_name" varchar
  );
  
  CREATE TABLE "insurance_pages_b_content_sec" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"anchor" varchar,
  	"include_table_content" boolean,
  	"content" jsonb,
  	"block_name" varchar
  );
  
  CREATE TABLE "insurance_pages_b_detailed_card_best_for_tags" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"item" varchar
  );
  
  CREATE TABLE "insurance_pages_b_pros_cons_pros" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"item" varchar
  );
  
  CREATE TABLE "insurance_pages_b_pros_cons_cons" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"item" varchar
  );
  
  CREATE TABLE "insurance_pages_b_pros_cons" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"pros_title" varchar DEFAULT 'Pros',
  	"cons_title" varchar DEFAULT 'Cons',
  	"block_name" varchar
  );
  
  CREATE TABLE "insurance_pages_b_detailed_card" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"carrier_config_carrier" varchar,
  	"carrier_config_vertical" "enum_insurance_pages_b_detailed_card_carrier_config_vertical",
  	"carrier_logo_id" integer,
  	"card_expanded" boolean,
  	"editorial_overview" jsonb,
  	"block_name" varchar
  );
  
  CREATE TABLE "insurance_pages_b_small_card" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"carrier_name_carrier" varchar,
  	"carrier_name_vertical" "enum_insurance_pages_b_small_card_carrier_name_vertical",
  	"logo_id" integer,
  	"description" jsonb,
  	"button_text" varchar,
  	"button_u_r_l_type" "enum_insurance_pages_b_small_card_button_u_r_l_type" DEFAULT 'reference',
  	"button_u_r_l_new_tab" boolean,
  	"button_u_r_l_url" varchar,
  	"button_u_r_l_anchor" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "insurance_pages_b_comparison_card" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"comparsion_items_vertical" "enum_insurance_pages_b_comparison_card_comparsion_items__t8vhgs",
  	"block_name" varchar
  );
  
  CREATE TABLE "insurance_pages_b_map_card" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"carrier_config_carrier" varchar,
  	"carrier_config_vertical" "enum_insurance_pages_b_map_card_carrier_config_vertical",
  	"block_name" varchar
  );
  
  CREATE TABLE "insurance_pages_b_reviews_card" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"carrier_config_carrier" varchar,
  	"carrier_config_vertical" "enum_insurance_pages_b_reviews_card_carrier_config_vertical",
  	"block_name" varchar
  );
  
  CREATE TABLE "insurance_pages_b_short_card" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"carrier_config_carrier" varchar,
  	"carrier_config_vertical" "enum_insurance_pages_b_short_card_carrier_config_vertical",
  	"carrier_logo_id" integer,
  	"description" jsonb,
  	"block_name" varchar
  );
  
  CREATE TABLE "insurance_pages_b_small_card_grid" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"block_name" varchar
  );
  
  CREATE TABLE "insurance_pages_b_carrier_cards" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"headline" varchar,
  	"description" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "insurance_pages_blocks_sources" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"title" varchar DEFAULT 'Sources',
  	"hide_author" boolean,
  	"content" jsonb,
  	"block_name" varchar
  );
  
  CREATE TABLE "insurance_pages_content_sections" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"bg_color" "enum_insurance_pages_content_sections_bg_color",
  	"padding" "enum_insurance_pages_content_sections_padding"
  );
  
  CREATE TABLE "insurance_pages_tags" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"item" varchar
  );
  
  CREATE TABLE "insurance_pages" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar,
  	"parent_path" varchar,
  	"slug" varchar,
  	"full_slug" varchar,
  	"hero_section_hero_type" "enum_insurance_pages_hero_section_hero_type",
  	"hero_section_hero_style" "enum_insurance_pages_hero_section_hero_style",
  	"hero_section_cta_type" "enum_insurance_pages_hero_section_cta_type",
  	"hero_section_heading" varchar,
  	"hero_section_subheading" varchar,
  	"hero_section_image_id" integer,
  	"hero_section_disclaimer" jsonb,
  	"hero_section_hero_author" boolean,
  	"hero_section_hero_breadcrumb" boolean,
  	"hero_section_hero_disclaimer" boolean,
  	"hero_section_hero_publish" boolean,
  	"breadcrumbs_disabled" boolean,
  	"breadcrumbs_position" "enum_insurance_pages_breadcrumbs_position",
  	"product_type" "enum_insurance_pages_product_type",
  	"layout" "enum_insurance_pages_layout" DEFAULT 'fixed-width',
  	"page_type" "enum_insurance_pages_page_type" DEFAULT 'insurance',
  	"state_page" boolean,
  	"state_list" varchar,
  	"last_editorial_update" timestamp(3) with time zone,
  	"disable_last_updated" boolean,
  	"show_last_updated_below_hero" boolean,
  	"related_mode" "enum_insurance_pages_related_mode" DEFAULT 'auto',
  	"related_card_layout" "enum_insurance_pages_related_card_layout",
  	"meta_title" varchar,
  	"meta_description" varchar,
  	"seo_image_id" integer,
  	"prevent_index" boolean,
  	"first_published_at" timestamp(3) with time zone,
  	"published_at" timestamp(3) with time zone,
  	"storyblok_uuid" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_insurance_pages_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "insurance_pages_texts" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"text" varchar
  );
  
  CREATE TABLE "insurance_pages_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"pages_id" integer,
  	"insurance_pages_id" integer,
  	"carrier_pages_id" integer,
  	"legal_pages_id" integer,
  	"authors_id" integer
  );
  
  CREATE TABLE "_insurance_pages_v_version_hero_section_form" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"button_text" varchar,
  	"pass_query_string" boolean,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_insurance_pages_v_blocks_button" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"button_text" varchar,
  	"button_url_type" "enum__insurance_pages_v_blocks_button_button_url_type" DEFAULT 'reference',
  	"button_url_new_tab" boolean,
  	"button_url_url" varchar,
  	"button_url_anchor" varchar,
  	"variant" "enum__insurance_pages_v_blocks_button_variant",
  	"button_width" "enum__insurance_pages_v_blocks_button_button_width",
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_insurance_pages_v_version_hero_section_hero_highlights" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"icon_id" integer,
  	"text" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_insurance_pages_v_version_breadcrumbs_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"link_type" "enum__insurance_pages_v_version_breadcrumbs_items_link_type" DEFAULT 'reference',
  	"link_new_tab" boolean,
  	"link_url" varchar,
  	"link_anchor" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "__insurance_pages_v_b_logos_v_logo_carousel_item" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"image_id" integer,
  	"_uuid" varchar
  );
  
  CREATE TABLE "__insurance_pages_v_b_logos_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"vertical" "enum___insurance_pages_v_b_logos_v_vertical",
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_insurance_pages_v_blocks_tabs_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"content" jsonb,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_insurance_pages_v_blocks_tabs" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"default_tab" numeric,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "__insurance_pages_v_b_page_sec_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"bg_color" "enum___insurance_pages_v_b_page_sec_v_bg_color",
  	"padding" "enum___insurance_pages_v_b_page_sec_v_padding",
  	"paragraph" jsonb,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "__insurance_pages_v_b_content_sec_v" (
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
  
  CREATE TABLE "__insurance_pages_v_b_detailed_card_v_best_for_tags" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"item" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "__insurance_pages_v_b_pros_cons_v_pros" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"item" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "__insurance_pages_v_b_pros_cons_v_cons" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"item" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "__insurance_pages_v_b_pros_cons_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"pros_title" varchar DEFAULT 'Pros',
  	"cons_title" varchar DEFAULT 'Cons',
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "__insurance_pages_v_b_detailed_card_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"carrier_config_carrier" varchar,
  	"carrier_config_vertical" "enum___insurance_pages_v_b_detailed_card_v_carrier_conf_1lmackm",
  	"carrier_logo_id" integer,
  	"card_expanded" boolean,
  	"editorial_overview" jsonb,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "__insurance_pages_v_b_small_card_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"carrier_name_carrier" varchar,
  	"carrier_name_vertical" "enum___insurance_pages_v_b_small_card_v_carrier_name_vertical",
  	"logo_id" integer,
  	"description" jsonb,
  	"button_text" varchar,
  	"button_u_r_l_type" "enum___insurance_pages_v_b_small_card_v_button_u_r_l_type" DEFAULT 'reference',
  	"button_u_r_l_new_tab" boolean,
  	"button_u_r_l_url" varchar,
  	"button_u_r_l_anchor" varchar,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "__insurance_pages_v_b_comparison_card_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"comparsion_items_vertical" "enum___insurance_pages_v_b_comparison_card_v_comparsion__rzhsoy",
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "__insurance_pages_v_b_map_card_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"carrier_config_carrier" varchar,
  	"carrier_config_vertical" "enum___insurance_pages_v_b_map_card_v_carrier_config_vertical",
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "__insurance_pages_v_b_reviews_card_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"carrier_config_carrier" varchar,
  	"carrier_config_vertical" "enum___insurance_pages_v_b_reviews_card_v_carrier_confi_1ghmp8v",
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "__insurance_pages_v_b_short_card_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"carrier_config_carrier" varchar,
  	"carrier_config_vertical" "enum___insurance_pages_v_b_short_card_v_carrier_config_vertical",
  	"carrier_logo_id" integer,
  	"description" jsonb,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "__insurance_pages_v_b_small_card_grid_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "__insurance_pages_v_b_carrier_cards_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"headline" varchar,
  	"description" varchar,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_insurance_pages_v_blocks_sources" (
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
  
  CREATE TABLE "_insurance_pages_v_version_content_sections" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"bg_color" "enum__insurance_pages_v_version_content_sections_bg_color",
  	"padding" "enum__insurance_pages_v_version_content_sections_padding",
  	"_uuid" varchar
  );
  
  CREATE TABLE "_insurance_pages_v_version_tags" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"item" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_insurance_pages_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_name" varchar,
  	"version_parent_path" varchar,
  	"version_slug" varchar,
  	"version_full_slug" varchar,
  	"version_hero_section_hero_type" "enum__insurance_pages_v_version_hero_section_hero_type",
  	"version_hero_section_hero_style" "enum__insurance_pages_v_version_hero_section_hero_style",
  	"version_hero_section_cta_type" "enum__insurance_pages_v_version_hero_section_cta_type",
  	"version_hero_section_heading" varchar,
  	"version_hero_section_subheading" varchar,
  	"version_hero_section_image_id" integer,
  	"version_hero_section_disclaimer" jsonb,
  	"version_hero_section_hero_author" boolean,
  	"version_hero_section_hero_breadcrumb" boolean,
  	"version_hero_section_hero_disclaimer" boolean,
  	"version_hero_section_hero_publish" boolean,
  	"version_breadcrumbs_disabled" boolean,
  	"version_breadcrumbs_position" "enum__insurance_pages_v_version_breadcrumbs_position",
  	"version_product_type" "enum__insurance_pages_v_version_product_type",
  	"version_layout" "enum__insurance_pages_v_version_layout" DEFAULT 'fixed-width',
  	"version_page_type" "enum__insurance_pages_v_version_page_type" DEFAULT 'insurance',
  	"version_state_page" boolean,
  	"version_state_list" varchar,
  	"version_last_editorial_update" timestamp(3) with time zone,
  	"version_disable_last_updated" boolean,
  	"version_show_last_updated_below_hero" boolean,
  	"version_related_mode" "enum__insurance_pages_v_version_related_mode" DEFAULT 'auto',
  	"version_related_card_layout" "enum__insurance_pages_v_version_related_card_layout",
  	"version_meta_title" varchar,
  	"version_meta_description" varchar,
  	"version_seo_image_id" integer,
  	"version_prevent_index" boolean,
  	"version_first_published_at" timestamp(3) with time zone,
  	"version_published_at" timestamp(3) with time zone,
  	"version_storyblok_uuid" varchar,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__insurance_pages_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean,
  	"autosave" boolean
  );
  
  CREATE TABLE "_insurance_pages_v_texts" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"text" varchar
  );
  
  CREATE TABLE "_insurance_pages_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"pages_id" integer,
  	"insurance_pages_id" integer,
  	"carrier_pages_id" integer,
  	"legal_pages_id" integer,
  	"authors_id" integer
  );
  
  CREATE TABLE "carrier_pages_hero_section_form" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"button_text" varchar,
  	"pass_query_string" boolean
  );
  
  CREATE TABLE "carrier_pages_blocks_button" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"button_text" varchar,
  	"button_url_type" "enum_carrier_pages_blocks_button_button_url_type" DEFAULT 'reference',
  	"button_url_new_tab" boolean,
  	"button_url_url" varchar,
  	"button_url_anchor" varchar,
  	"variant" "enum_carrier_pages_blocks_button_variant",
  	"button_width" "enum_carrier_pages_blocks_button_button_width",
  	"block_name" varchar
  );
  
  CREATE TABLE "carrier_pages_hero_section_hero_highlights" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"icon_id" integer,
  	"text" varchar
  );
  
  CREATE TABLE "carrier_pages_breadcrumbs_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"link_type" "enum_carrier_pages_breadcrumbs_items_link_type" DEFAULT 'reference',
  	"link_new_tab" boolean,
  	"link_url" varchar,
  	"link_anchor" varchar
  );
  
  CREATE TABLE "carrier_pages_b_logos_logo_carousel_item" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"image_id" integer
  );
  
  CREATE TABLE "carrier_pages_b_logos" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"vertical" "enum_carrier_pages_b_logos_vertical",
  	"block_name" varchar
  );
  
  CREATE TABLE "carrier_pages_blocks_tabs_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"content" jsonb
  );
  
  CREATE TABLE "carrier_pages_blocks_tabs" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"default_tab" numeric,
  	"block_name" varchar
  );
  
  CREATE TABLE "carrier_pages_b_page_sec" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"bg_color" "enum_carrier_pages_b_page_sec_bg_color",
  	"padding" "enum_carrier_pages_b_page_sec_padding",
  	"paragraph" jsonb,
  	"block_name" varchar
  );
  
  CREATE TABLE "carrier_pages_b_content_sec" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"anchor" varchar,
  	"include_table_content" boolean,
  	"content" jsonb,
  	"block_name" varchar
  );
  
  CREATE TABLE "carrier_pages_b_detailed_card_best_for_tags" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"item" varchar
  );
  
  CREATE TABLE "carrier_pages_b_pros_cons_pros" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"item" varchar
  );
  
  CREATE TABLE "carrier_pages_b_pros_cons_cons" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"item" varchar
  );
  
  CREATE TABLE "carrier_pages_b_pros_cons" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"pros_title" varchar DEFAULT 'Pros',
  	"cons_title" varchar DEFAULT 'Cons',
  	"block_name" varchar
  );
  
  CREATE TABLE "carrier_pages_b_detailed_card" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"carrier_config_carrier" varchar,
  	"carrier_config_vertical" "enum_carrier_pages_b_detailed_card_carrier_config_vertical",
  	"carrier_logo_id" integer,
  	"card_expanded" boolean,
  	"editorial_overview" jsonb,
  	"block_name" varchar
  );
  
  CREATE TABLE "carrier_pages_b_small_card" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"carrier_name_carrier" varchar,
  	"carrier_name_vertical" "enum_carrier_pages_b_small_card_carrier_name_vertical",
  	"logo_id" integer,
  	"description" jsonb,
  	"button_text" varchar,
  	"button_u_r_l_type" "enum_carrier_pages_b_small_card_button_u_r_l_type" DEFAULT 'reference',
  	"button_u_r_l_new_tab" boolean,
  	"button_u_r_l_url" varchar,
  	"button_u_r_l_anchor" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "carrier_pages_b_comparison_card" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"comparsion_items_vertical" "enum_carrier_pages_b_comparison_card_comparsion_items_vertical",
  	"block_name" varchar
  );
  
  CREATE TABLE "carrier_pages_b_map_card" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"carrier_config_carrier" varchar,
  	"carrier_config_vertical" "enum_carrier_pages_b_map_card_carrier_config_vertical",
  	"block_name" varchar
  );
  
  CREATE TABLE "carrier_pages_b_reviews_card" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"carrier_config_carrier" varchar,
  	"carrier_config_vertical" "enum_carrier_pages_b_reviews_card_carrier_config_vertical",
  	"block_name" varchar
  );
  
  CREATE TABLE "carrier_pages_b_short_card" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"carrier_config_carrier" varchar,
  	"carrier_config_vertical" "enum_carrier_pages_b_short_card_carrier_config_vertical",
  	"carrier_logo_id" integer,
  	"description" jsonb,
  	"block_name" varchar
  );
  
  CREATE TABLE "carrier_pages_b_small_card_grid" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"block_name" varchar
  );
  
  CREATE TABLE "carrier_pages_b_carrier_cards" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"headline" varchar,
  	"description" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "carrier_pages_blocks_sources" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"title" varchar DEFAULT 'Sources',
  	"hide_author" boolean,
  	"content" jsonb,
  	"block_name" varchar
  );
  
  CREATE TABLE "carrier_pages_content_sections" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"bg_color" "enum_carrier_pages_content_sections_bg_color",
  	"padding" "enum_carrier_pages_content_sections_padding"
  );
  
  CREATE TABLE "carrier_pages_tags" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"item" varchar
  );
  
  CREATE TABLE "carrier_pages" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar,
  	"parent_path" varchar,
  	"slug" varchar,
  	"full_slug" varchar,
  	"hero_section_hero_type" "enum_carrier_pages_hero_section_hero_type",
  	"hero_section_hero_style" "enum_carrier_pages_hero_section_hero_style",
  	"hero_section_cta_type" "enum_carrier_pages_hero_section_cta_type",
  	"hero_section_heading" varchar,
  	"hero_section_subheading" varchar,
  	"hero_section_image_id" integer,
  	"hero_section_disclaimer" jsonb,
  	"hero_section_hero_author" boolean,
  	"hero_section_hero_breadcrumb" boolean,
  	"hero_section_hero_disclaimer" boolean,
  	"hero_section_hero_publish" boolean,
  	"breadcrumbs_disabled" boolean,
  	"breadcrumbs_position" "enum_carrier_pages_breadcrumbs_position",
  	"widget_content_carrier_description" jsonb,
  	"widget_content_editorial_review" jsonb,
  	"widget_content_how_driver_feel_content" varchar,
  	"widget_content_tags" varchar,
  	"product_type" "enum_carrier_pages_product_type",
  	"layout" "enum_carrier_pages_layout" DEFAULT 'fixed-width',
  	"page_type" "enum_carrier_pages_page_type" DEFAULT 'insurance',
  	"state_page" boolean,
  	"state_list" varchar,
  	"last_editorial_update" timestamp(3) with time zone,
  	"disable_last_updated" boolean,
  	"show_last_updated_below_hero" boolean,
  	"related_mode" "enum_carrier_pages_related_mode" DEFAULT 'auto',
  	"related_card_layout" "enum_carrier_pages_related_card_layout",
  	"meta_title" varchar,
  	"meta_description" varchar,
  	"seo_image_id" integer,
  	"prevent_index" boolean,
  	"first_published_at" timestamp(3) with time zone,
  	"published_at" timestamp(3) with time zone,
  	"storyblok_uuid" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_carrier_pages_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "carrier_pages_texts" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"text" varchar
  );
  
  CREATE TABLE "carrier_pages_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"pages_id" integer,
  	"insurance_pages_id" integer,
  	"carrier_pages_id" integer,
  	"legal_pages_id" integer,
  	"authors_id" integer
  );
  
  CREATE TABLE "_carrier_pages_v_version_hero_section_form" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"button_text" varchar,
  	"pass_query_string" boolean,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_carrier_pages_v_blocks_button" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"button_text" varchar,
  	"button_url_type" "enum__carrier_pages_v_blocks_button_button_url_type" DEFAULT 'reference',
  	"button_url_new_tab" boolean,
  	"button_url_url" varchar,
  	"button_url_anchor" varchar,
  	"variant" "enum__carrier_pages_v_blocks_button_variant",
  	"button_width" "enum__carrier_pages_v_blocks_button_button_width",
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_carrier_pages_v_version_hero_section_hero_highlights" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"icon_id" integer,
  	"text" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_carrier_pages_v_version_breadcrumbs_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"link_type" "enum__carrier_pages_v_version_breadcrumbs_items_link_type" DEFAULT 'reference',
  	"link_new_tab" boolean,
  	"link_url" varchar,
  	"link_anchor" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "__carrier_pages_v_b_logos_v_logo_carousel_item" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"image_id" integer,
  	"_uuid" varchar
  );
  
  CREATE TABLE "__carrier_pages_v_b_logos_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"vertical" "enum___carrier_pages_v_b_logos_v_vertical",
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_carrier_pages_v_blocks_tabs_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"content" jsonb,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_carrier_pages_v_blocks_tabs" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"default_tab" numeric,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "__carrier_pages_v_b_page_sec_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"bg_color" "enum___carrier_pages_v_b_page_sec_v_bg_color",
  	"padding" "enum___carrier_pages_v_b_page_sec_v_padding",
  	"paragraph" jsonb,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "__carrier_pages_v_b_content_sec_v" (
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
  
  CREATE TABLE "__carrier_pages_v_b_detailed_card_v_best_for_tags" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"item" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "__carrier_pages_v_b_pros_cons_v_pros" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"item" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "__carrier_pages_v_b_pros_cons_v_cons" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"item" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "__carrier_pages_v_b_pros_cons_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"pros_title" varchar DEFAULT 'Pros',
  	"cons_title" varchar DEFAULT 'Cons',
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "__carrier_pages_v_b_detailed_card_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"carrier_config_carrier" varchar,
  	"carrier_config_vertical" "enum___carrier_pages_v_b_detailed_card_v_carrier_config__6u8v76",
  	"carrier_logo_id" integer,
  	"card_expanded" boolean,
  	"editorial_overview" jsonb,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "__carrier_pages_v_b_small_card_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"carrier_name_carrier" varchar,
  	"carrier_name_vertical" "enum___carrier_pages_v_b_small_card_v_carrier_name_vertical",
  	"logo_id" integer,
  	"description" jsonb,
  	"button_text" varchar,
  	"button_u_r_l_type" "enum___carrier_pages_v_b_small_card_v_button_u_r_l_type" DEFAULT 'reference',
  	"button_u_r_l_new_tab" boolean,
  	"button_u_r_l_url" varchar,
  	"button_u_r_l_anchor" varchar,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "__carrier_pages_v_b_comparison_card_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"comparsion_items_vertical" "enum___carrier_pages_v_b_comparison_card_v_comparsion_it_iyqzpa",
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "__carrier_pages_v_b_map_card_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"carrier_config_carrier" varchar,
  	"carrier_config_vertical" "enum___carrier_pages_v_b_map_card_v_carrier_config_vertical",
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "__carrier_pages_v_b_reviews_card_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"carrier_config_carrier" varchar,
  	"carrier_config_vertical" "enum___carrier_pages_v_b_reviews_card_v_carrier_config_vertical",
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "__carrier_pages_v_b_short_card_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"carrier_config_carrier" varchar,
  	"carrier_config_vertical" "enum___carrier_pages_v_b_short_card_v_carrier_config_vertical",
  	"carrier_logo_id" integer,
  	"description" jsonb,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "__carrier_pages_v_b_small_card_grid_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "__carrier_pages_v_b_carrier_cards_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"headline" varchar,
  	"description" varchar,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_carrier_pages_v_blocks_sources" (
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
  
  CREATE TABLE "_carrier_pages_v_version_content_sections" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"bg_color" "enum__carrier_pages_v_version_content_sections_bg_color",
  	"padding" "enum__carrier_pages_v_version_content_sections_padding",
  	"_uuid" varchar
  );
  
  CREATE TABLE "_carrier_pages_v_version_tags" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"item" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_carrier_pages_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_name" varchar,
  	"version_parent_path" varchar,
  	"version_slug" varchar,
  	"version_full_slug" varchar,
  	"version_hero_section_hero_type" "enum__carrier_pages_v_version_hero_section_hero_type",
  	"version_hero_section_hero_style" "enum__carrier_pages_v_version_hero_section_hero_style",
  	"version_hero_section_cta_type" "enum__carrier_pages_v_version_hero_section_cta_type",
  	"version_hero_section_heading" varchar,
  	"version_hero_section_subheading" varchar,
  	"version_hero_section_image_id" integer,
  	"version_hero_section_disclaimer" jsonb,
  	"version_hero_section_hero_author" boolean,
  	"version_hero_section_hero_breadcrumb" boolean,
  	"version_hero_section_hero_disclaimer" boolean,
  	"version_hero_section_hero_publish" boolean,
  	"version_breadcrumbs_disabled" boolean,
  	"version_breadcrumbs_position" "enum__carrier_pages_v_version_breadcrumbs_position",
  	"version_widget_content_carrier_description" jsonb,
  	"version_widget_content_editorial_review" jsonb,
  	"version_widget_content_how_driver_feel_content" varchar,
  	"version_widget_content_tags" varchar,
  	"version_product_type" "enum__carrier_pages_v_version_product_type",
  	"version_layout" "enum__carrier_pages_v_version_layout" DEFAULT 'fixed-width',
  	"version_page_type" "enum__carrier_pages_v_version_page_type" DEFAULT 'insurance',
  	"version_state_page" boolean,
  	"version_state_list" varchar,
  	"version_last_editorial_update" timestamp(3) with time zone,
  	"version_disable_last_updated" boolean,
  	"version_show_last_updated_below_hero" boolean,
  	"version_related_mode" "enum__carrier_pages_v_version_related_mode" DEFAULT 'auto',
  	"version_related_card_layout" "enum__carrier_pages_v_version_related_card_layout",
  	"version_meta_title" varchar,
  	"version_meta_description" varchar,
  	"version_seo_image_id" integer,
  	"version_prevent_index" boolean,
  	"version_first_published_at" timestamp(3) with time zone,
  	"version_published_at" timestamp(3) with time zone,
  	"version_storyblok_uuid" varchar,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__carrier_pages_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean,
  	"autosave" boolean
  );
  
  CREATE TABLE "_carrier_pages_v_texts" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"text" varchar
  );
  
  CREATE TABLE "_carrier_pages_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"pages_id" integer,
  	"insurance_pages_id" integer,
  	"carrier_pages_id" integer,
  	"legal_pages_id" integer,
  	"authors_id" integer
  );
  
  CREATE TABLE "legal_pages" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar,
  	"parent_path" varchar,
  	"slug" varchar,
  	"full_slug" varchar,
  	"title" varchar,
  	"subtitle" varchar,
  	"effective_date" timestamp(3) with time zone,
  	"last_updated" timestamp(3) with time zone,
  	"content" jsonb,
  	"meta_title" varchar,
  	"meta_description" varchar,
  	"seo_image_id" integer,
  	"prevent_index" boolean,
  	"first_published_at" timestamp(3) with time zone,
  	"published_at" timestamp(3) with time zone,
  	"storyblok_uuid" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_legal_pages_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "_legal_pages_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_name" varchar,
  	"version_parent_path" varchar,
  	"version_slug" varchar,
  	"version_full_slug" varchar,
  	"version_title" varchar,
  	"version_subtitle" varchar,
  	"version_effective_date" timestamp(3) with time zone,
  	"version_last_updated" timestamp(3) with time zone,
  	"version_content" jsonb,
  	"version_meta_title" varchar,
  	"version_meta_description" varchar,
  	"version_seo_image_id" integer,
  	"version_prevent_index" boolean,
  	"version_first_published_at" timestamp(3) with time zone,
  	"version_published_at" timestamp(3) with time zone,
  	"version_storyblok_uuid" varchar,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__legal_pages_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean,
  	"autosave" boolean
  );
  
  CREATE TABLE "authors" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar,
  	"parent_path" varchar DEFAULT 'authors',
  	"slug" varchar,
  	"full_slug" varchar,
  	"job_title" varchar,
  	"profile_image_id" integer,
  	"short_bio" jsonb,
  	"full_bio" jsonb,
  	"credentials" jsonb,
  	"expertise" jsonb,
  	"linked_in_u_r_l_type" "enum_authors_linked_in_u_r_l_type" DEFAULT 'reference',
  	"linked_in_u_r_l_new_tab" boolean,
  	"linked_in_u_r_l_url" varchar,
  	"linked_in_u_r_l_anchor" varchar,
  	"twitter_u_r_l_type" "enum_authors_twitter_u_r_l_type" DEFAULT 'reference',
  	"twitter_u_r_l_new_tab" boolean,
  	"twitter_u_r_l_url" varchar,
  	"twitter_u_r_l_anchor" varchar,
  	"related_article_layout" "enum_authors_related_article_layout" DEFAULT 'list',
  	"first_published_at" timestamp(3) with time zone,
  	"published_at" timestamp(3) with time zone,
  	"storyblok_uuid" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_authors_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "authors_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"pages_id" integer,
  	"insurance_pages_id" integer,
  	"carrier_pages_id" integer,
  	"legal_pages_id" integer,
  	"authors_id" integer
  );
  
  CREATE TABLE "_authors_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_name" varchar,
  	"version_parent_path" varchar DEFAULT 'authors',
  	"version_slug" varchar,
  	"version_full_slug" varchar,
  	"version_job_title" varchar,
  	"version_profile_image_id" integer,
  	"version_short_bio" jsonb,
  	"version_full_bio" jsonb,
  	"version_credentials" jsonb,
  	"version_expertise" jsonb,
  	"version_linked_in_u_r_l_type" "enum__authors_v_version_linked_in_u_r_l_type" DEFAULT 'reference',
  	"version_linked_in_u_r_l_new_tab" boolean,
  	"version_linked_in_u_r_l_url" varchar,
  	"version_linked_in_u_r_l_anchor" varchar,
  	"version_twitter_u_r_l_type" "enum__authors_v_version_twitter_u_r_l_type" DEFAULT 'reference',
  	"version_twitter_u_r_l_new_tab" boolean,
  	"version_twitter_u_r_l_url" varchar,
  	"version_twitter_u_r_l_anchor" varchar,
  	"version_related_article_layout" "enum__authors_v_version_related_article_layout" DEFAULT 'list',
  	"version_first_published_at" timestamp(3) with time zone,
  	"version_published_at" timestamp(3) with time zone,
  	"version_storyblok_uuid" varchar,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__authors_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean,
  	"autosave" boolean
  );
  
  CREATE TABLE "_authors_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"pages_id" integer,
  	"insurance_pages_id" integer,
  	"carrier_pages_id" integer,
  	"legal_pages_id" integer,
  	"authors_id" integer
  );
  
  CREATE TABLE "media" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"alt" varchar,
  	"title" varchar,
  	"storyblok_asset_id" numeric,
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
  
  CREATE TABLE "users_sessions" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"created_at" timestamp(3) with time zone,
  	"expires_at" timestamp(3) with time zone NOT NULL
  );
  
  CREATE TABLE "users" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar,
  	"role" "enum_users_role" DEFAULT 'editor' NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"email" varchar NOT NULL,
  	"reset_password_token" varchar,
  	"reset_password_expiration" timestamp(3) with time zone,
  	"salt" varchar,
  	"hash" varchar,
  	"reset_password_requested_at" timestamp(3) with time zone,
  	"login_attempts" numeric DEFAULT 0,
  	"lock_until" timestamp(3) with time zone
  );
  
  CREATE TABLE "payload_kv" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"key" varchar NOT NULL,
  	"data" jsonb NOT NULL
  );
  
  CREATE TABLE "payload_locked_documents" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"global_slug" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_locked_documents_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"pages_id" integer,
  	"insurance_pages_id" integer,
  	"carrier_pages_id" integer,
  	"legal_pages_id" integer,
  	"authors_id" integer,
  	"media_id" integer,
  	"users_id" integer
  );
  
  CREATE TABLE "payload_preferences" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"key" varchar,
  	"value" jsonb,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_preferences_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"users_id" integer
  );
  
  CREATE TABLE "payload_migrations" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar,
  	"batch" numeric,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "nav_mega_cols_links" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"link_type" "enum_nav_mega_cols_links_link_type" DEFAULT 'reference',
  	"link_new_tab" boolean,
  	"link_url" varchar,
  	"link_anchor" varchar
  );
  
  CREATE TABLE "nav_mega_cols" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"heading" varchar
  );
  
  CREATE TABLE "nav_mega_promo" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"description" varchar,
  	"image_id" integer,
  	"cta_text" varchar,
  	"cta_link_type" "enum_nav_mega_promo_cta_link_type" DEFAULT 'reference',
  	"cta_link_new_tab" boolean,
  	"cta_link_url" varchar,
  	"cta_link_anchor" varchar
  );
  
  CREATE TABLE "nav_mega" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "nav_menu" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"link_type" "enum_nav_menu_link_type" DEFAULT 'reference',
  	"link_new_tab" boolean,
  	"link_url" varchar,
  	"link_anchor" varchar
  );
  
  CREATE TABLE "nav_footer_cols_links" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"link_type" "enum_nav_footer_cols_links_link_type" DEFAULT 'reference',
  	"link_new_tab" boolean,
  	"link_url" varchar,
  	"link_anchor" varchar
  );
  
  CREATE TABLE "nav_footer_cols" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"heading" varchar
  );
  
  CREATE TABLE "nav_footer_legal" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"link_type" "enum_nav_footer_legal_link_type" DEFAULT 'reference',
  	"link_new_tab" boolean,
  	"link_url" varchar,
  	"link_anchor" varchar
  );
  
  CREATE TABLE "site_navigation" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"logo_id" integer,
  	"main_footer_logo_id" integer,
  	"main_footer_footer_disclaimer" jsonb,
  	"_status" "enum_site_navigation_status" DEFAULT 'draft',
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "site_navigation_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"pages_id" integer,
  	"insurance_pages_id" integer,
  	"carrier_pages_id" integer,
  	"legal_pages_id" integer,
  	"authors_id" integer
  );
  
  CREATE TABLE "_nav_mega_cols_links_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"link_type" "enum__nav_mega_cols_links_v_link_type" DEFAULT 'reference',
  	"link_new_tab" boolean,
  	"link_url" varchar,
  	"link_anchor" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_nav_mega_cols_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_nav_mega_promo_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"description" varchar,
  	"image_id" integer,
  	"cta_text" varchar,
  	"cta_link_type" "enum__nav_mega_promo_v_cta_link_type" DEFAULT 'reference',
  	"cta_link_new_tab" boolean,
  	"cta_link_url" varchar,
  	"cta_link_anchor" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_nav_mega_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_nav_menu_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"link_type" "enum__nav_menu_v_link_type" DEFAULT 'reference',
  	"link_new_tab" boolean,
  	"link_url" varchar,
  	"link_anchor" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_nav_footer_cols_links_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"link_type" "enum__nav_footer_cols_links_v_link_type" DEFAULT 'reference',
  	"link_new_tab" boolean,
  	"link_url" varchar,
  	"link_anchor" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_nav_footer_cols_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_nav_footer_legal_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"link_type" "enum__nav_footer_legal_v_link_type" DEFAULT 'reference',
  	"link_new_tab" boolean,
  	"link_url" varchar,
  	"link_anchor" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_site_navigation_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"version_logo_id" integer,
  	"version_main_footer_logo_id" integer,
  	"version_main_footer_footer_disclaimer" jsonb,
  	"version__status" "enum__site_navigation_v_version_status" DEFAULT 'draft',
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean
  );
  
  CREATE TABLE "_site_navigation_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"pages_id" integer,
  	"insurance_pages_id" integer,
  	"carrier_pages_id" integer,
  	"legal_pages_id" integer,
  	"authors_id" integer
  );
  
  CREATE TABLE "site_schema_contact_point_block" (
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
  
  CREATE TABLE "site_schema_founder_block" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"name" varchar,
  	"job_title" varchar
  );
  
  CREATE TABLE "site_schema_same_as_block" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"item" varchar
  );
  
  CREATE TABLE "site_schema" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar,
  	"legal_name" varchar,
  	"url" varchar,
  	"description" varchar,
  	"logo_id" integer,
  	"founding_date" varchar,
  	"street_address" varchar,
  	"address_locality" varchar,
  	"address_region" varchar,
  	"postal_code" varchar,
  	"address_country" varchar,
  	"_status" "enum_site_schema_status" DEFAULT 'draft',
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "_site_schema_v_version_contact_point_block" (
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
  
  CREATE TABLE "_site_schema_v_version_founder_block" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar,
  	"job_title" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_site_schema_v_version_same_as_block" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"item" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_site_schema_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"version_name" varchar,
  	"version_legal_name" varchar,
  	"version_url" varchar,
  	"version_description" varchar,
  	"version_logo_id" integer,
  	"version_founding_date" varchar,
  	"version_street_address" varchar,
  	"version_address_locality" varchar,
  	"version_address_region" varchar,
  	"version_postal_code" varchar,
  	"version_address_country" varchar,
  	"version__status" "enum__site_schema_v_version_status" DEFAULT 'draft',
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean
  );
  
  ALTER TABLE "pages_hero_section_form" ADD CONSTRAINT "pages_hero_section_form_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages_blocks_button" ADD CONSTRAINT "pages_blocks_button_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages_hero_section_hero_highlights" ADD CONSTRAINT "pages_hero_section_hero_highlights_icon_id_media_id_fk" FOREIGN KEY ("icon_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "pages_hero_section_hero_highlights" ADD CONSTRAINT "pages_hero_section_hero_highlights_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages_breadcrumbs_items" ADD CONSTRAINT "pages_breadcrumbs_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages_b_home_hero" ADD CONSTRAINT "pages_b_home_hero_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "pages_b_home_hero" ADD CONSTRAINT "pages_b_home_hero_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages_b_logos_logo_carousel_item" ADD CONSTRAINT "pages_b_logos_logo_carousel_item_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "pages_b_logos_logo_carousel_item" ADD CONSTRAINT "pages_b_logos_logo_carousel_item_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages_b_logos"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages_b_logos" ADD CONSTRAINT "pages_b_logos_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages_blocks_tabs_items" ADD CONSTRAINT "pages_blocks_tabs_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages_blocks_tabs"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages_blocks_tabs" ADD CONSTRAINT "pages_blocks_tabs_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages_b_page_sec" ADD CONSTRAINT "pages_b_page_sec_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "about_secs_items" ADD CONSTRAINT "about_secs_items_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "about_secs_items" ADD CONSTRAINT "about_secs_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."about_secs"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "about_secs" ADD CONSTRAINT "about_secs_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages_article_listing" ADD CONSTRAINT "pages_article_listing_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages" ADD CONSTRAINT "pages_hero_section_image_id_media_id_fk" FOREIGN KEY ("hero_section_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "pages" ADD CONSTRAINT "pages_seo_image_id_media_id_fk" FOREIGN KEY ("seo_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "pages_rels" ADD CONSTRAINT "pages_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages_rels" ADD CONSTRAINT "pages_rels_pages_fk" FOREIGN KEY ("pages_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages_rels" ADD CONSTRAINT "pages_rels_insurance_pages_fk" FOREIGN KEY ("insurance_pages_id") REFERENCES "public"."insurance_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages_rels" ADD CONSTRAINT "pages_rels_carrier_pages_fk" FOREIGN KEY ("carrier_pages_id") REFERENCES "public"."carrier_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages_rels" ADD CONSTRAINT "pages_rels_legal_pages_fk" FOREIGN KEY ("legal_pages_id") REFERENCES "public"."legal_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages_rels" ADD CONSTRAINT "pages_rels_authors_fk" FOREIGN KEY ("authors_id") REFERENCES "public"."authors"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_version_hero_section_form" ADD CONSTRAINT "_pages_v_version_hero_section_form_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_button" ADD CONSTRAINT "_pages_v_blocks_button_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_version_hero_section_hero_highlights" ADD CONSTRAINT "_pages_v_version_hero_section_hero_highlights_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_version_hero_section_hero_highlights" ADD CONSTRAINT "_pages_v_version_hero_section_hero_highlights_icon__7bce371b_fk" FOREIGN KEY ("icon_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_pages_v_version_breadcrumbs_items" ADD CONSTRAINT "_pages_v_version_breadcrumbs_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "__pages_v_b_home_hero_v" ADD CONSTRAINT "__pages_v_b_home_hero_v_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "__pages_v_b_home_hero_v" ADD CONSTRAINT "__pages_v_b_home_hero_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "__pages_v_b_logos_v_logo_carousel_item" ADD CONSTRAINT "__pages_v_b_logos_v_logo_carousel_item_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "__pages_v_b_logos_v_logo_carousel_item" ADD CONSTRAINT "__pages_v_b_logos_v_logo_carousel_item_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."__pages_v_b_logos_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "__pages_v_b_logos_v" ADD CONSTRAINT "__pages_v_b_logos_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_tabs_items" ADD CONSTRAINT "_pages_v_blocks_tabs_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v_blocks_tabs"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_tabs" ADD CONSTRAINT "_pages_v_blocks_tabs_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "__pages_v_b_page_sec_v" ADD CONSTRAINT "__pages_v_b_page_sec_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_about_secs_items_v" ADD CONSTRAINT "_about_secs_items_v_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_about_secs_items_v" ADD CONSTRAINT "_about_secs_items_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_about_secs_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_about_secs_v" ADD CONSTRAINT "_about_secs_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_version_article_listing" ADD CONSTRAINT "_pages_v_version_article_listing_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v" ADD CONSTRAINT "_pages_v_parent_id_pages_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."pages"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_pages_v" ADD CONSTRAINT "_pages_v_version_hero_section_image_id_media_id_fk" FOREIGN KEY ("version_hero_section_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_pages_v" ADD CONSTRAINT "_pages_v_version_seo_image_id_media_id_fk" FOREIGN KEY ("version_seo_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_pages_v_rels" ADD CONSTRAINT "_pages_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_rels" ADD CONSTRAINT "_pages_v_rels_pages_fk" FOREIGN KEY ("pages_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_rels" ADD CONSTRAINT "_pages_v_rels_insurance_pages_fk" FOREIGN KEY ("insurance_pages_id") REFERENCES "public"."insurance_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_rels" ADD CONSTRAINT "_pages_v_rels_carrier_pages_fk" FOREIGN KEY ("carrier_pages_id") REFERENCES "public"."carrier_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_rels" ADD CONSTRAINT "_pages_v_rels_legal_pages_fk" FOREIGN KEY ("legal_pages_id") REFERENCES "public"."legal_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_rels" ADD CONSTRAINT "_pages_v_rels_authors_fk" FOREIGN KEY ("authors_id") REFERENCES "public"."authors"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "insurance_pages_hero_section_form" ADD CONSTRAINT "insurance_pages_hero_section_form_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."insurance_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "insurance_pages_blocks_button" ADD CONSTRAINT "insurance_pages_blocks_button_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."insurance_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "insurance_pages_hero_section_hero_highlights" ADD CONSTRAINT "insurance_pages_hero_section_hero_highlights_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."insurance_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "insurance_pages_hero_section_hero_highlights" ADD CONSTRAINT "insurance_pages_hero_section_hero_highlights_icon_i_3d5733f3_fk" FOREIGN KEY ("icon_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "insurance_pages_breadcrumbs_items" ADD CONSTRAINT "insurance_pages_breadcrumbs_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."insurance_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "insurance_pages_b_logos_logo_carousel_item" ADD CONSTRAINT "insurance_pages_b_logos_logo_carousel_item_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "insurance_pages_b_logos_logo_carousel_item" ADD CONSTRAINT "insurance_pages_b_logos_logo_carousel_item_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."insurance_pages_b_logos"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "insurance_pages_b_logos" ADD CONSTRAINT "insurance_pages_b_logos_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."insurance_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "insurance_pages_blocks_tabs_items" ADD CONSTRAINT "insurance_pages_blocks_tabs_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."insurance_pages_blocks_tabs"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "insurance_pages_blocks_tabs" ADD CONSTRAINT "insurance_pages_blocks_tabs_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."insurance_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "insurance_pages_b_page_sec" ADD CONSTRAINT "insurance_pages_b_page_sec_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."insurance_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "insurance_pages_b_content_sec" ADD CONSTRAINT "insurance_pages_b_content_sec_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."insurance_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "insurance_pages_b_detailed_card_best_for_tags" ADD CONSTRAINT "insurance_pages_b_detailed_card_best_for_tags_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."insurance_pages_b_detailed_card"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "insurance_pages_b_pros_cons_pros" ADD CONSTRAINT "insurance_pages_b_pros_cons_pros_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."insurance_pages_b_pros_cons"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "insurance_pages_b_pros_cons_cons" ADD CONSTRAINT "insurance_pages_b_pros_cons_cons_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."insurance_pages_b_pros_cons"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "insurance_pages_b_pros_cons" ADD CONSTRAINT "insurance_pages_b_pros_cons_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."insurance_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "insurance_pages_b_detailed_card" ADD CONSTRAINT "insurance_pages_b_detailed_card_carrier_logo_id_media_id_fk" FOREIGN KEY ("carrier_logo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "insurance_pages_b_detailed_card" ADD CONSTRAINT "insurance_pages_b_detailed_card_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."insurance_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "insurance_pages_b_small_card" ADD CONSTRAINT "insurance_pages_b_small_card_logo_id_media_id_fk" FOREIGN KEY ("logo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "insurance_pages_b_small_card" ADD CONSTRAINT "insurance_pages_b_small_card_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."insurance_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "insurance_pages_b_comparison_card" ADD CONSTRAINT "insurance_pages_b_comparison_card_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."insurance_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "insurance_pages_b_map_card" ADD CONSTRAINT "insurance_pages_b_map_card_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."insurance_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "insurance_pages_b_reviews_card" ADD CONSTRAINT "insurance_pages_b_reviews_card_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."insurance_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "insurance_pages_b_short_card" ADD CONSTRAINT "insurance_pages_b_short_card_carrier_logo_id_media_id_fk" FOREIGN KEY ("carrier_logo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "insurance_pages_b_short_card" ADD CONSTRAINT "insurance_pages_b_short_card_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."insurance_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "insurance_pages_b_small_card_grid" ADD CONSTRAINT "insurance_pages_b_small_card_grid_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."insurance_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "insurance_pages_b_carrier_cards" ADD CONSTRAINT "insurance_pages_b_carrier_cards_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."insurance_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "insurance_pages_blocks_sources" ADD CONSTRAINT "insurance_pages_blocks_sources_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."insurance_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "insurance_pages_content_sections" ADD CONSTRAINT "insurance_pages_content_sections_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."insurance_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "insurance_pages_tags" ADD CONSTRAINT "insurance_pages_tags_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."insurance_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "insurance_pages" ADD CONSTRAINT "insurance_pages_hero_section_image_id_media_id_fk" FOREIGN KEY ("hero_section_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "insurance_pages" ADD CONSTRAINT "insurance_pages_seo_image_id_media_id_fk" FOREIGN KEY ("seo_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "insurance_pages_texts" ADD CONSTRAINT "insurance_pages_texts_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."insurance_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "insurance_pages_rels" ADD CONSTRAINT "insurance_pages_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."insurance_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "insurance_pages_rels" ADD CONSTRAINT "insurance_pages_rels_pages_fk" FOREIGN KEY ("pages_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "insurance_pages_rels" ADD CONSTRAINT "insurance_pages_rels_insurance_pages_fk" FOREIGN KEY ("insurance_pages_id") REFERENCES "public"."insurance_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "insurance_pages_rels" ADD CONSTRAINT "insurance_pages_rels_carrier_pages_fk" FOREIGN KEY ("carrier_pages_id") REFERENCES "public"."carrier_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "insurance_pages_rels" ADD CONSTRAINT "insurance_pages_rels_legal_pages_fk" FOREIGN KEY ("legal_pages_id") REFERENCES "public"."legal_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "insurance_pages_rels" ADD CONSTRAINT "insurance_pages_rels_authors_fk" FOREIGN KEY ("authors_id") REFERENCES "public"."authors"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_insurance_pages_v_version_hero_section_form" ADD CONSTRAINT "_insurance_pages_v_version_hero_section_form_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_insurance_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_insurance_pages_v_blocks_button" ADD CONSTRAINT "_insurance_pages_v_blocks_button_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_insurance_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_insurance_pages_v_version_hero_section_hero_highlights" ADD CONSTRAINT "_insurance_pages_v_version_hero_section_hero_highli_87fee4ca_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_insurance_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_insurance_pages_v_version_hero_section_hero_highlights" ADD CONSTRAINT "_insurance_pages_v_version_hero_section_hero_highli_53e7fb86_fk" FOREIGN KEY ("icon_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_insurance_pages_v_version_breadcrumbs_items" ADD CONSTRAINT "_insurance_pages_v_version_breadcrumbs_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_insurance_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "__insurance_pages_v_b_logos_v_logo_carousel_item" ADD CONSTRAINT "__insurance_pages_v_b_logos_v_logo_carousel_item_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."__insurance_pages_v_b_logos_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "__insurance_pages_v_b_logos_v_logo_carousel_item" ADD CONSTRAINT "__insurance_pages_v_b_logos_v_logo_carousel_item_im_dd5cd334_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "__insurance_pages_v_b_logos_v" ADD CONSTRAINT "__insurance_pages_v_b_logos_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_insurance_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_insurance_pages_v_blocks_tabs_items" ADD CONSTRAINT "_insurance_pages_v_blocks_tabs_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_insurance_pages_v_blocks_tabs"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_insurance_pages_v_blocks_tabs" ADD CONSTRAINT "_insurance_pages_v_blocks_tabs_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_insurance_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "__insurance_pages_v_b_page_sec_v" ADD CONSTRAINT "__insurance_pages_v_b_page_sec_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_insurance_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "__insurance_pages_v_b_content_sec_v" ADD CONSTRAINT "__insurance_pages_v_b_content_sec_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_insurance_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "__insurance_pages_v_b_detailed_card_v_best_for_tags" ADD CONSTRAINT "__insurance_pages_v_b_detailed_card_v_best_for_tags_108690a5_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."__insurance_pages_v_b_detailed_card_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "__insurance_pages_v_b_pros_cons_v_pros" ADD CONSTRAINT "__insurance_pages_v_b_pros_cons_v_pros_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."__insurance_pages_v_b_pros_cons_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "__insurance_pages_v_b_pros_cons_v_cons" ADD CONSTRAINT "__insurance_pages_v_b_pros_cons_v_cons_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."__insurance_pages_v_b_pros_cons_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "__insurance_pages_v_b_pros_cons_v" ADD CONSTRAINT "__insurance_pages_v_b_pros_cons_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_insurance_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "__insurance_pages_v_b_detailed_card_v" ADD CONSTRAINT "__insurance_pages_v_b_detailed_card_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_insurance_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "__insurance_pages_v_b_detailed_card_v" ADD CONSTRAINT "__insurance_pages_v_b_detailed_card_v_carrier_logo__b27af0cf_fk" FOREIGN KEY ("carrier_logo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "__insurance_pages_v_b_small_card_v" ADD CONSTRAINT "__insurance_pages_v_b_small_card_v_logo_id_media_id_fk" FOREIGN KEY ("logo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "__insurance_pages_v_b_small_card_v" ADD CONSTRAINT "__insurance_pages_v_b_small_card_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_insurance_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "__insurance_pages_v_b_comparison_card_v" ADD CONSTRAINT "__insurance_pages_v_b_comparison_card_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_insurance_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "__insurance_pages_v_b_map_card_v" ADD CONSTRAINT "__insurance_pages_v_b_map_card_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_insurance_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "__insurance_pages_v_b_reviews_card_v" ADD CONSTRAINT "__insurance_pages_v_b_reviews_card_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_insurance_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "__insurance_pages_v_b_short_card_v" ADD CONSTRAINT "__insurance_pages_v_b_short_card_v_carrier_logo_id_media_id_fk" FOREIGN KEY ("carrier_logo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "__insurance_pages_v_b_short_card_v" ADD CONSTRAINT "__insurance_pages_v_b_short_card_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_insurance_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "__insurance_pages_v_b_small_card_grid_v" ADD CONSTRAINT "__insurance_pages_v_b_small_card_grid_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_insurance_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "__insurance_pages_v_b_carrier_cards_v" ADD CONSTRAINT "__insurance_pages_v_b_carrier_cards_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_insurance_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_insurance_pages_v_blocks_sources" ADD CONSTRAINT "_insurance_pages_v_blocks_sources_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_insurance_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_insurance_pages_v_version_content_sections" ADD CONSTRAINT "_insurance_pages_v_version_content_sections_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_insurance_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_insurance_pages_v_version_tags" ADD CONSTRAINT "_insurance_pages_v_version_tags_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_insurance_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_insurance_pages_v" ADD CONSTRAINT "_insurance_pages_v_parent_id_insurance_pages_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."insurance_pages"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_insurance_pages_v" ADD CONSTRAINT "_insurance_pages_v_version_hero_section_image_id_media_id_fk" FOREIGN KEY ("version_hero_section_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_insurance_pages_v" ADD CONSTRAINT "_insurance_pages_v_version_seo_image_id_media_id_fk" FOREIGN KEY ("version_seo_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_insurance_pages_v_texts" ADD CONSTRAINT "_insurance_pages_v_texts_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_insurance_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_insurance_pages_v_rels" ADD CONSTRAINT "_insurance_pages_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_insurance_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_insurance_pages_v_rels" ADD CONSTRAINT "_insurance_pages_v_rels_pages_fk" FOREIGN KEY ("pages_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_insurance_pages_v_rels" ADD CONSTRAINT "_insurance_pages_v_rels_insurance_pages_fk" FOREIGN KEY ("insurance_pages_id") REFERENCES "public"."insurance_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_insurance_pages_v_rels" ADD CONSTRAINT "_insurance_pages_v_rels_carrier_pages_fk" FOREIGN KEY ("carrier_pages_id") REFERENCES "public"."carrier_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_insurance_pages_v_rels" ADD CONSTRAINT "_insurance_pages_v_rels_legal_pages_fk" FOREIGN KEY ("legal_pages_id") REFERENCES "public"."legal_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_insurance_pages_v_rels" ADD CONSTRAINT "_insurance_pages_v_rels_authors_fk" FOREIGN KEY ("authors_id") REFERENCES "public"."authors"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "carrier_pages_hero_section_form" ADD CONSTRAINT "carrier_pages_hero_section_form_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."carrier_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "carrier_pages_blocks_button" ADD CONSTRAINT "carrier_pages_blocks_button_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."carrier_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "carrier_pages_hero_section_hero_highlights" ADD CONSTRAINT "carrier_pages_hero_section_hero_highlights_icon_id_media_id_fk" FOREIGN KEY ("icon_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "carrier_pages_hero_section_hero_highlights" ADD CONSTRAINT "carrier_pages_hero_section_hero_highlights_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."carrier_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "carrier_pages_breadcrumbs_items" ADD CONSTRAINT "carrier_pages_breadcrumbs_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."carrier_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "carrier_pages_b_logos_logo_carousel_item" ADD CONSTRAINT "carrier_pages_b_logos_logo_carousel_item_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "carrier_pages_b_logos_logo_carousel_item" ADD CONSTRAINT "carrier_pages_b_logos_logo_carousel_item_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."carrier_pages_b_logos"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "carrier_pages_b_logos" ADD CONSTRAINT "carrier_pages_b_logos_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."carrier_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "carrier_pages_blocks_tabs_items" ADD CONSTRAINT "carrier_pages_blocks_tabs_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."carrier_pages_blocks_tabs"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "carrier_pages_blocks_tabs" ADD CONSTRAINT "carrier_pages_blocks_tabs_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."carrier_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "carrier_pages_b_page_sec" ADD CONSTRAINT "carrier_pages_b_page_sec_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."carrier_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "carrier_pages_b_content_sec" ADD CONSTRAINT "carrier_pages_b_content_sec_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."carrier_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "carrier_pages_b_detailed_card_best_for_tags" ADD CONSTRAINT "carrier_pages_b_detailed_card_best_for_tags_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."carrier_pages_b_detailed_card"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "carrier_pages_b_pros_cons_pros" ADD CONSTRAINT "carrier_pages_b_pros_cons_pros_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."carrier_pages_b_pros_cons"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "carrier_pages_b_pros_cons_cons" ADD CONSTRAINT "carrier_pages_b_pros_cons_cons_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."carrier_pages_b_pros_cons"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "carrier_pages_b_pros_cons" ADD CONSTRAINT "carrier_pages_b_pros_cons_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."carrier_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "carrier_pages_b_detailed_card" ADD CONSTRAINT "carrier_pages_b_detailed_card_carrier_logo_id_media_id_fk" FOREIGN KEY ("carrier_logo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "carrier_pages_b_detailed_card" ADD CONSTRAINT "carrier_pages_b_detailed_card_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."carrier_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "carrier_pages_b_small_card" ADD CONSTRAINT "carrier_pages_b_small_card_logo_id_media_id_fk" FOREIGN KEY ("logo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "carrier_pages_b_small_card" ADD CONSTRAINT "carrier_pages_b_small_card_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."carrier_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "carrier_pages_b_comparison_card" ADD CONSTRAINT "carrier_pages_b_comparison_card_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."carrier_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "carrier_pages_b_map_card" ADD CONSTRAINT "carrier_pages_b_map_card_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."carrier_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "carrier_pages_b_reviews_card" ADD CONSTRAINT "carrier_pages_b_reviews_card_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."carrier_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "carrier_pages_b_short_card" ADD CONSTRAINT "carrier_pages_b_short_card_carrier_logo_id_media_id_fk" FOREIGN KEY ("carrier_logo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "carrier_pages_b_short_card" ADD CONSTRAINT "carrier_pages_b_short_card_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."carrier_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "carrier_pages_b_small_card_grid" ADD CONSTRAINT "carrier_pages_b_small_card_grid_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."carrier_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "carrier_pages_b_carrier_cards" ADD CONSTRAINT "carrier_pages_b_carrier_cards_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."carrier_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "carrier_pages_blocks_sources" ADD CONSTRAINT "carrier_pages_blocks_sources_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."carrier_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "carrier_pages_content_sections" ADD CONSTRAINT "carrier_pages_content_sections_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."carrier_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "carrier_pages_tags" ADD CONSTRAINT "carrier_pages_tags_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."carrier_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "carrier_pages" ADD CONSTRAINT "carrier_pages_hero_section_image_id_media_id_fk" FOREIGN KEY ("hero_section_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "carrier_pages" ADD CONSTRAINT "carrier_pages_seo_image_id_media_id_fk" FOREIGN KEY ("seo_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "carrier_pages_texts" ADD CONSTRAINT "carrier_pages_texts_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."carrier_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "carrier_pages_rels" ADD CONSTRAINT "carrier_pages_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."carrier_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "carrier_pages_rels" ADD CONSTRAINT "carrier_pages_rels_pages_fk" FOREIGN KEY ("pages_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "carrier_pages_rels" ADD CONSTRAINT "carrier_pages_rels_insurance_pages_fk" FOREIGN KEY ("insurance_pages_id") REFERENCES "public"."insurance_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "carrier_pages_rels" ADD CONSTRAINT "carrier_pages_rels_carrier_pages_fk" FOREIGN KEY ("carrier_pages_id") REFERENCES "public"."carrier_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "carrier_pages_rels" ADD CONSTRAINT "carrier_pages_rels_legal_pages_fk" FOREIGN KEY ("legal_pages_id") REFERENCES "public"."legal_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "carrier_pages_rels" ADD CONSTRAINT "carrier_pages_rels_authors_fk" FOREIGN KEY ("authors_id") REFERENCES "public"."authors"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_carrier_pages_v_version_hero_section_form" ADD CONSTRAINT "_carrier_pages_v_version_hero_section_form_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_carrier_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_carrier_pages_v_blocks_button" ADD CONSTRAINT "_carrier_pages_v_blocks_button_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_carrier_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_carrier_pages_v_version_hero_section_hero_highlights" ADD CONSTRAINT "_carrier_pages_v_version_hero_section_hero_highligh_3506376e_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_carrier_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_carrier_pages_v_version_hero_section_hero_highlights" ADD CONSTRAINT "_carrier_pages_v_version_hero_section_hero_highligh_b9409e5a_fk" FOREIGN KEY ("icon_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_carrier_pages_v_version_breadcrumbs_items" ADD CONSTRAINT "_carrier_pages_v_version_breadcrumbs_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_carrier_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "__carrier_pages_v_b_logos_v_logo_carousel_item" ADD CONSTRAINT "__carrier_pages_v_b_logos_v_logo_carousel_item_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."__carrier_pages_v_b_logos_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "__carrier_pages_v_b_logos_v_logo_carousel_item" ADD CONSTRAINT "__carrier_pages_v_b_logos_v_logo_carousel_item_imag_1e70b170_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "__carrier_pages_v_b_logos_v" ADD CONSTRAINT "__carrier_pages_v_b_logos_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_carrier_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_carrier_pages_v_blocks_tabs_items" ADD CONSTRAINT "_carrier_pages_v_blocks_tabs_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_carrier_pages_v_blocks_tabs"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_carrier_pages_v_blocks_tabs" ADD CONSTRAINT "_carrier_pages_v_blocks_tabs_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_carrier_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "__carrier_pages_v_b_page_sec_v" ADD CONSTRAINT "__carrier_pages_v_b_page_sec_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_carrier_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "__carrier_pages_v_b_content_sec_v" ADD CONSTRAINT "__carrier_pages_v_b_content_sec_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_carrier_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "__carrier_pages_v_b_detailed_card_v_best_for_tags" ADD CONSTRAINT "__carrier_pages_v_b_detailed_card_v_best_for_tags_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."__carrier_pages_v_b_detailed_card_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "__carrier_pages_v_b_pros_cons_v_pros" ADD CONSTRAINT "__carrier_pages_v_b_pros_cons_v_pros_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."__carrier_pages_v_b_pros_cons_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "__carrier_pages_v_b_pros_cons_v_cons" ADD CONSTRAINT "__carrier_pages_v_b_pros_cons_v_cons_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."__carrier_pages_v_b_pros_cons_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "__carrier_pages_v_b_pros_cons_v" ADD CONSTRAINT "__carrier_pages_v_b_pros_cons_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_carrier_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "__carrier_pages_v_b_detailed_card_v" ADD CONSTRAINT "__carrier_pages_v_b_detailed_card_v_carrier_logo_id_media_id_fk" FOREIGN KEY ("carrier_logo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "__carrier_pages_v_b_detailed_card_v" ADD CONSTRAINT "__carrier_pages_v_b_detailed_card_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_carrier_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "__carrier_pages_v_b_small_card_v" ADD CONSTRAINT "__carrier_pages_v_b_small_card_v_logo_id_media_id_fk" FOREIGN KEY ("logo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "__carrier_pages_v_b_small_card_v" ADD CONSTRAINT "__carrier_pages_v_b_small_card_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_carrier_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "__carrier_pages_v_b_comparison_card_v" ADD CONSTRAINT "__carrier_pages_v_b_comparison_card_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_carrier_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "__carrier_pages_v_b_map_card_v" ADD CONSTRAINT "__carrier_pages_v_b_map_card_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_carrier_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "__carrier_pages_v_b_reviews_card_v" ADD CONSTRAINT "__carrier_pages_v_b_reviews_card_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_carrier_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "__carrier_pages_v_b_short_card_v" ADD CONSTRAINT "__carrier_pages_v_b_short_card_v_carrier_logo_id_media_id_fk" FOREIGN KEY ("carrier_logo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "__carrier_pages_v_b_short_card_v" ADD CONSTRAINT "__carrier_pages_v_b_short_card_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_carrier_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "__carrier_pages_v_b_small_card_grid_v" ADD CONSTRAINT "__carrier_pages_v_b_small_card_grid_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_carrier_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "__carrier_pages_v_b_carrier_cards_v" ADD CONSTRAINT "__carrier_pages_v_b_carrier_cards_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_carrier_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_carrier_pages_v_blocks_sources" ADD CONSTRAINT "_carrier_pages_v_blocks_sources_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_carrier_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_carrier_pages_v_version_content_sections" ADD CONSTRAINT "_carrier_pages_v_version_content_sections_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_carrier_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_carrier_pages_v_version_tags" ADD CONSTRAINT "_carrier_pages_v_version_tags_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_carrier_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_carrier_pages_v" ADD CONSTRAINT "_carrier_pages_v_parent_id_carrier_pages_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."carrier_pages"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_carrier_pages_v" ADD CONSTRAINT "_carrier_pages_v_version_hero_section_image_id_media_id_fk" FOREIGN KEY ("version_hero_section_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_carrier_pages_v" ADD CONSTRAINT "_carrier_pages_v_version_seo_image_id_media_id_fk" FOREIGN KEY ("version_seo_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_carrier_pages_v_texts" ADD CONSTRAINT "_carrier_pages_v_texts_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_carrier_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_carrier_pages_v_rels" ADD CONSTRAINT "_carrier_pages_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_carrier_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_carrier_pages_v_rels" ADD CONSTRAINT "_carrier_pages_v_rels_pages_fk" FOREIGN KEY ("pages_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_carrier_pages_v_rels" ADD CONSTRAINT "_carrier_pages_v_rels_insurance_pages_fk" FOREIGN KEY ("insurance_pages_id") REFERENCES "public"."insurance_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_carrier_pages_v_rels" ADD CONSTRAINT "_carrier_pages_v_rels_carrier_pages_fk" FOREIGN KEY ("carrier_pages_id") REFERENCES "public"."carrier_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_carrier_pages_v_rels" ADD CONSTRAINT "_carrier_pages_v_rels_legal_pages_fk" FOREIGN KEY ("legal_pages_id") REFERENCES "public"."legal_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_carrier_pages_v_rels" ADD CONSTRAINT "_carrier_pages_v_rels_authors_fk" FOREIGN KEY ("authors_id") REFERENCES "public"."authors"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "legal_pages" ADD CONSTRAINT "legal_pages_seo_image_id_media_id_fk" FOREIGN KEY ("seo_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_legal_pages_v" ADD CONSTRAINT "_legal_pages_v_parent_id_legal_pages_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."legal_pages"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_legal_pages_v" ADD CONSTRAINT "_legal_pages_v_version_seo_image_id_media_id_fk" FOREIGN KEY ("version_seo_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "authors" ADD CONSTRAINT "authors_profile_image_id_media_id_fk" FOREIGN KEY ("profile_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "authors_rels" ADD CONSTRAINT "authors_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."authors"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "authors_rels" ADD CONSTRAINT "authors_rels_pages_fk" FOREIGN KEY ("pages_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "authors_rels" ADD CONSTRAINT "authors_rels_insurance_pages_fk" FOREIGN KEY ("insurance_pages_id") REFERENCES "public"."insurance_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "authors_rels" ADD CONSTRAINT "authors_rels_carrier_pages_fk" FOREIGN KEY ("carrier_pages_id") REFERENCES "public"."carrier_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "authors_rels" ADD CONSTRAINT "authors_rels_legal_pages_fk" FOREIGN KEY ("legal_pages_id") REFERENCES "public"."legal_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "authors_rels" ADD CONSTRAINT "authors_rels_authors_fk" FOREIGN KEY ("authors_id") REFERENCES "public"."authors"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_authors_v" ADD CONSTRAINT "_authors_v_parent_id_authors_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."authors"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_authors_v" ADD CONSTRAINT "_authors_v_version_profile_image_id_media_id_fk" FOREIGN KEY ("version_profile_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_authors_v_rels" ADD CONSTRAINT "_authors_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_authors_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_authors_v_rels" ADD CONSTRAINT "_authors_v_rels_pages_fk" FOREIGN KEY ("pages_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_authors_v_rels" ADD CONSTRAINT "_authors_v_rels_insurance_pages_fk" FOREIGN KEY ("insurance_pages_id") REFERENCES "public"."insurance_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_authors_v_rels" ADD CONSTRAINT "_authors_v_rels_carrier_pages_fk" FOREIGN KEY ("carrier_pages_id") REFERENCES "public"."carrier_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_authors_v_rels" ADD CONSTRAINT "_authors_v_rels_legal_pages_fk" FOREIGN KEY ("legal_pages_id") REFERENCES "public"."legal_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_authors_v_rels" ADD CONSTRAINT "_authors_v_rels_authors_fk" FOREIGN KEY ("authors_id") REFERENCES "public"."authors"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "users_sessions" ADD CONSTRAINT "users_sessions_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."payload_locked_documents"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_pages_fk" FOREIGN KEY ("pages_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_insurance_pages_fk" FOREIGN KEY ("insurance_pages_id") REFERENCES "public"."insurance_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_carrier_pages_fk" FOREIGN KEY ("carrier_pages_id") REFERENCES "public"."carrier_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_legal_pages_fk" FOREIGN KEY ("legal_pages_id") REFERENCES "public"."legal_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_authors_fk" FOREIGN KEY ("authors_id") REFERENCES "public"."authors"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."payload_preferences"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "nav_mega_cols_links" ADD CONSTRAINT "nav_mega_cols_links_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."nav_mega_cols"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "nav_mega_cols" ADD CONSTRAINT "nav_mega_cols_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."nav_mega"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "nav_mega_promo" ADD CONSTRAINT "nav_mega_promo_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "nav_mega_promo" ADD CONSTRAINT "nav_mega_promo_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."nav_mega"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "nav_mega" ADD CONSTRAINT "nav_mega_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."nav_menu"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "nav_menu" ADD CONSTRAINT "nav_menu_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."site_navigation"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "nav_footer_cols_links" ADD CONSTRAINT "nav_footer_cols_links_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."nav_footer_cols"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "nav_footer_cols" ADD CONSTRAINT "nav_footer_cols_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."site_navigation"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "nav_footer_legal" ADD CONSTRAINT "nav_footer_legal_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."site_navigation"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "site_navigation" ADD CONSTRAINT "site_navigation_logo_id_media_id_fk" FOREIGN KEY ("logo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "site_navigation" ADD CONSTRAINT "site_navigation_main_footer_logo_id_media_id_fk" FOREIGN KEY ("main_footer_logo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "site_navigation_rels" ADD CONSTRAINT "site_navigation_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."site_navigation"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "site_navigation_rels" ADD CONSTRAINT "site_navigation_rels_pages_fk" FOREIGN KEY ("pages_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "site_navigation_rels" ADD CONSTRAINT "site_navigation_rels_insurance_pages_fk" FOREIGN KEY ("insurance_pages_id") REFERENCES "public"."insurance_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "site_navigation_rels" ADD CONSTRAINT "site_navigation_rels_carrier_pages_fk" FOREIGN KEY ("carrier_pages_id") REFERENCES "public"."carrier_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "site_navigation_rels" ADD CONSTRAINT "site_navigation_rels_legal_pages_fk" FOREIGN KEY ("legal_pages_id") REFERENCES "public"."legal_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "site_navigation_rels" ADD CONSTRAINT "site_navigation_rels_authors_fk" FOREIGN KEY ("authors_id") REFERENCES "public"."authors"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_nav_mega_cols_links_v" ADD CONSTRAINT "_nav_mega_cols_links_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_nav_mega_cols_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_nav_mega_cols_v" ADD CONSTRAINT "_nav_mega_cols_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_nav_mega_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_nav_mega_promo_v" ADD CONSTRAINT "_nav_mega_promo_v_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_nav_mega_promo_v" ADD CONSTRAINT "_nav_mega_promo_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_nav_mega_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_nav_mega_v" ADD CONSTRAINT "_nav_mega_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_nav_menu_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_nav_menu_v" ADD CONSTRAINT "_nav_menu_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_site_navigation_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_nav_footer_cols_links_v" ADD CONSTRAINT "_nav_footer_cols_links_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_nav_footer_cols_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_nav_footer_cols_v" ADD CONSTRAINT "_nav_footer_cols_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_site_navigation_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_nav_footer_legal_v" ADD CONSTRAINT "_nav_footer_legal_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_site_navigation_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_site_navigation_v" ADD CONSTRAINT "_site_navigation_v_version_logo_id_media_id_fk" FOREIGN KEY ("version_logo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_site_navigation_v" ADD CONSTRAINT "_site_navigation_v_version_main_footer_logo_id_media_id_fk" FOREIGN KEY ("version_main_footer_logo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_site_navigation_v_rels" ADD CONSTRAINT "_site_navigation_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_site_navigation_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_site_navigation_v_rels" ADD CONSTRAINT "_site_navigation_v_rels_pages_fk" FOREIGN KEY ("pages_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_site_navigation_v_rels" ADD CONSTRAINT "_site_navigation_v_rels_insurance_pages_fk" FOREIGN KEY ("insurance_pages_id") REFERENCES "public"."insurance_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_site_navigation_v_rels" ADD CONSTRAINT "_site_navigation_v_rels_carrier_pages_fk" FOREIGN KEY ("carrier_pages_id") REFERENCES "public"."carrier_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_site_navigation_v_rels" ADD CONSTRAINT "_site_navigation_v_rels_legal_pages_fk" FOREIGN KEY ("legal_pages_id") REFERENCES "public"."legal_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_site_navigation_v_rels" ADD CONSTRAINT "_site_navigation_v_rels_authors_fk" FOREIGN KEY ("authors_id") REFERENCES "public"."authors"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "site_schema_contact_point_block" ADD CONSTRAINT "site_schema_contact_point_block_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."site_schema"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "site_schema_founder_block" ADD CONSTRAINT "site_schema_founder_block_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."site_schema"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "site_schema_same_as_block" ADD CONSTRAINT "site_schema_same_as_block_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."site_schema"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "site_schema" ADD CONSTRAINT "site_schema_logo_id_media_id_fk" FOREIGN KEY ("logo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_site_schema_v_version_contact_point_block" ADD CONSTRAINT "_site_schema_v_version_contact_point_block_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_site_schema_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_site_schema_v_version_founder_block" ADD CONSTRAINT "_site_schema_v_version_founder_block_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_site_schema_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_site_schema_v_version_same_as_block" ADD CONSTRAINT "_site_schema_v_version_same_as_block_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_site_schema_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_site_schema_v" ADD CONSTRAINT "_site_schema_v_version_logo_id_media_id_fk" FOREIGN KEY ("version_logo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "pages_hero_section_form_order_idx" ON "pages_hero_section_form" USING btree ("_order");
  CREATE INDEX "pages_hero_section_form_parent_id_idx" ON "pages_hero_section_form" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_button_order_idx" ON "pages_blocks_button" USING btree ("_order");
  CREATE INDEX "pages_blocks_button_parent_id_idx" ON "pages_blocks_button" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_button_path_idx" ON "pages_blocks_button" USING btree ("_path");
  CREATE INDEX "pages_hero_section_hero_highlights_order_idx" ON "pages_hero_section_hero_highlights" USING btree ("_order");
  CREATE INDEX "pages_hero_section_hero_highlights_parent_id_idx" ON "pages_hero_section_hero_highlights" USING btree ("_parent_id");
  CREATE INDEX "pages_hero_section_hero_highlights_icon_idx" ON "pages_hero_section_hero_highlights" USING btree ("icon_id");
  CREATE INDEX "pages_breadcrumbs_items_order_idx" ON "pages_breadcrumbs_items" USING btree ("_order");
  CREATE INDEX "pages_breadcrumbs_items_parent_id_idx" ON "pages_breadcrumbs_items" USING btree ("_parent_id");
  CREATE INDEX "pages_b_home_hero_order_idx" ON "pages_b_home_hero" USING btree ("_order");
  CREATE INDEX "pages_b_home_hero_parent_id_idx" ON "pages_b_home_hero" USING btree ("_parent_id");
  CREATE INDEX "pages_b_home_hero_path_idx" ON "pages_b_home_hero" USING btree ("_path");
  CREATE INDEX "pages_b_home_hero_image_idx" ON "pages_b_home_hero" USING btree ("image_id");
  CREATE INDEX "pages_b_logos_logo_carousel_item_order_idx" ON "pages_b_logos_logo_carousel_item" USING btree ("_order");
  CREATE INDEX "pages_b_logos_logo_carousel_item_parent_id_idx" ON "pages_b_logos_logo_carousel_item" USING btree ("_parent_id");
  CREATE INDEX "pages_b_logos_logo_carousel_item_image_idx" ON "pages_b_logos_logo_carousel_item" USING btree ("image_id");
  CREATE INDEX "pages_b_logos_order_idx" ON "pages_b_logos" USING btree ("_order");
  CREATE INDEX "pages_b_logos_parent_id_idx" ON "pages_b_logos" USING btree ("_parent_id");
  CREATE INDEX "pages_b_logos_path_idx" ON "pages_b_logos" USING btree ("_path");
  CREATE INDEX "pages_blocks_tabs_items_order_idx" ON "pages_blocks_tabs_items" USING btree ("_order");
  CREATE INDEX "pages_blocks_tabs_items_parent_id_idx" ON "pages_blocks_tabs_items" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_tabs_order_idx" ON "pages_blocks_tabs" USING btree ("_order");
  CREATE INDEX "pages_blocks_tabs_parent_id_idx" ON "pages_blocks_tabs" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_tabs_path_idx" ON "pages_blocks_tabs" USING btree ("_path");
  CREATE INDEX "pages_b_page_sec_order_idx" ON "pages_b_page_sec" USING btree ("_order");
  CREATE INDEX "pages_b_page_sec_parent_id_idx" ON "pages_b_page_sec" USING btree ("_parent_id");
  CREATE INDEX "pages_b_page_sec_path_idx" ON "pages_b_page_sec" USING btree ("_path");
  CREATE INDEX "about_secs_items_order_idx" ON "about_secs_items" USING btree ("_order");
  CREATE INDEX "about_secs_items_parent_id_idx" ON "about_secs_items" USING btree ("_parent_id");
  CREATE INDEX "about_secs_items_image_idx" ON "about_secs_items" USING btree ("image_id");
  CREATE INDEX "about_secs_order_idx" ON "about_secs" USING btree ("_order");
  CREATE INDEX "about_secs_parent_id_idx" ON "about_secs" USING btree ("_parent_id");
  CREATE INDEX "pages_article_listing_order_idx" ON "pages_article_listing" USING btree ("_order");
  CREATE INDEX "pages_article_listing_parent_id_idx" ON "pages_article_listing" USING btree ("_parent_id");
  CREATE INDEX "pages_slug_idx" ON "pages" USING btree ("slug");
  CREATE UNIQUE INDEX "pages_full_slug_idx" ON "pages" USING btree ("full_slug");
  CREATE INDEX "pages_hero_section_hero_section_image_idx" ON "pages" USING btree ("hero_section_image_id");
  CREATE INDEX "pages_seo_image_idx" ON "pages" USING btree ("seo_image_id");
  CREATE INDEX "pages_storyblok_uuid_idx" ON "pages" USING btree ("storyblok_uuid");
  CREATE INDEX "pages_updated_at_idx" ON "pages" USING btree ("updated_at");
  CREATE INDEX "pages_created_at_idx" ON "pages" USING btree ("created_at");
  CREATE INDEX "pages__status_idx" ON "pages" USING btree ("_status");
  CREATE INDEX "pages_rels_order_idx" ON "pages_rels" USING btree ("order");
  CREATE INDEX "pages_rels_parent_idx" ON "pages_rels" USING btree ("parent_id");
  CREATE INDEX "pages_rels_path_idx" ON "pages_rels" USING btree ("path");
  CREATE INDEX "pages_rels_pages_id_idx" ON "pages_rels" USING btree ("pages_id");
  CREATE INDEX "pages_rels_insurance_pages_id_idx" ON "pages_rels" USING btree ("insurance_pages_id");
  CREATE INDEX "pages_rels_carrier_pages_id_idx" ON "pages_rels" USING btree ("carrier_pages_id");
  CREATE INDEX "pages_rels_legal_pages_id_idx" ON "pages_rels" USING btree ("legal_pages_id");
  CREATE INDEX "pages_rels_authors_id_idx" ON "pages_rels" USING btree ("authors_id");
  CREATE INDEX "_pages_v_version_hero_section_form_order_idx" ON "_pages_v_version_hero_section_form" USING btree ("_order");
  CREATE INDEX "_pages_v_version_hero_section_form_parent_id_idx" ON "_pages_v_version_hero_section_form" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_button_order_idx" ON "_pages_v_blocks_button" USING btree ("_order");
  CREATE INDEX "_pages_v_blocks_button_parent_id_idx" ON "_pages_v_blocks_button" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_button_path_idx" ON "_pages_v_blocks_button" USING btree ("_path");
  CREATE INDEX "_pages_v_version_hero_section_hero_highlights_order_idx" ON "_pages_v_version_hero_section_hero_highlights" USING btree ("_order");
  CREATE INDEX "_pages_v_version_hero_section_hero_highlights_parent_id_idx" ON "_pages_v_version_hero_section_hero_highlights" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_version_hero_section_hero_highlights_icon_idx" ON "_pages_v_version_hero_section_hero_highlights" USING btree ("icon_id");
  CREATE INDEX "_pages_v_version_breadcrumbs_items_order_idx" ON "_pages_v_version_breadcrumbs_items" USING btree ("_order");
  CREATE INDEX "_pages_v_version_breadcrumbs_items_parent_id_idx" ON "_pages_v_version_breadcrumbs_items" USING btree ("_parent_id");
  CREATE INDEX "__pages_v_b_home_hero_v_order_idx" ON "__pages_v_b_home_hero_v" USING btree ("_order");
  CREATE INDEX "__pages_v_b_home_hero_v_parent_id_idx" ON "__pages_v_b_home_hero_v" USING btree ("_parent_id");
  CREATE INDEX "__pages_v_b_home_hero_v_path_idx" ON "__pages_v_b_home_hero_v" USING btree ("_path");
  CREATE INDEX "__pages_v_b_home_hero_v_image_idx" ON "__pages_v_b_home_hero_v" USING btree ("image_id");
  CREATE INDEX "__pages_v_b_logos_v_logo_carousel_item_order_idx" ON "__pages_v_b_logos_v_logo_carousel_item" USING btree ("_order");
  CREATE INDEX "__pages_v_b_logos_v_logo_carousel_item_parent_id_idx" ON "__pages_v_b_logos_v_logo_carousel_item" USING btree ("_parent_id");
  CREATE INDEX "__pages_v_b_logos_v_logo_carousel_item_image_idx" ON "__pages_v_b_logos_v_logo_carousel_item" USING btree ("image_id");
  CREATE INDEX "__pages_v_b_logos_v_order_idx" ON "__pages_v_b_logos_v" USING btree ("_order");
  CREATE INDEX "__pages_v_b_logos_v_parent_id_idx" ON "__pages_v_b_logos_v" USING btree ("_parent_id");
  CREATE INDEX "__pages_v_b_logos_v_path_idx" ON "__pages_v_b_logos_v" USING btree ("_path");
  CREATE INDEX "_pages_v_blocks_tabs_items_order_idx" ON "_pages_v_blocks_tabs_items" USING btree ("_order");
  CREATE INDEX "_pages_v_blocks_tabs_items_parent_id_idx" ON "_pages_v_blocks_tabs_items" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_tabs_order_idx" ON "_pages_v_blocks_tabs" USING btree ("_order");
  CREATE INDEX "_pages_v_blocks_tabs_parent_id_idx" ON "_pages_v_blocks_tabs" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_tabs_path_idx" ON "_pages_v_blocks_tabs" USING btree ("_path");
  CREATE INDEX "__pages_v_b_page_sec_v_order_idx" ON "__pages_v_b_page_sec_v" USING btree ("_order");
  CREATE INDEX "__pages_v_b_page_sec_v_parent_id_idx" ON "__pages_v_b_page_sec_v" USING btree ("_parent_id");
  CREATE INDEX "__pages_v_b_page_sec_v_path_idx" ON "__pages_v_b_page_sec_v" USING btree ("_path");
  CREATE INDEX "_about_secs_items_v_order_idx" ON "_about_secs_items_v" USING btree ("_order");
  CREATE INDEX "_about_secs_items_v_parent_id_idx" ON "_about_secs_items_v" USING btree ("_parent_id");
  CREATE INDEX "_about_secs_items_v_image_idx" ON "_about_secs_items_v" USING btree ("image_id");
  CREATE INDEX "_about_secs_v_order_idx" ON "_about_secs_v" USING btree ("_order");
  CREATE INDEX "_about_secs_v_parent_id_idx" ON "_about_secs_v" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_version_article_listing_order_idx" ON "_pages_v_version_article_listing" USING btree ("_order");
  CREATE INDEX "_pages_v_version_article_listing_parent_id_idx" ON "_pages_v_version_article_listing" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_parent_idx" ON "_pages_v" USING btree ("parent_id");
  CREATE INDEX "_pages_v_version_version_slug_idx" ON "_pages_v" USING btree ("version_slug");
  CREATE INDEX "_pages_v_version_version_full_slug_idx" ON "_pages_v" USING btree ("version_full_slug");
  CREATE INDEX "_pages_v_version_hero_section_version_hero_section_image_idx" ON "_pages_v" USING btree ("version_hero_section_image_id");
  CREATE INDEX "_pages_v_version_version_seo_image_idx" ON "_pages_v" USING btree ("version_seo_image_id");
  CREATE INDEX "_pages_v_version_version_storyblok_uuid_idx" ON "_pages_v" USING btree ("version_storyblok_uuid");
  CREATE INDEX "_pages_v_version_version_updated_at_idx" ON "_pages_v" USING btree ("version_updated_at");
  CREATE INDEX "_pages_v_version_version_created_at_idx" ON "_pages_v" USING btree ("version_created_at");
  CREATE INDEX "_pages_v_version_version__status_idx" ON "_pages_v" USING btree ("version__status");
  CREATE INDEX "_pages_v_created_at_idx" ON "_pages_v" USING btree ("created_at");
  CREATE INDEX "_pages_v_updated_at_idx" ON "_pages_v" USING btree ("updated_at");
  CREATE INDEX "_pages_v_latest_idx" ON "_pages_v" USING btree ("latest");
  CREATE INDEX "_pages_v_autosave_idx" ON "_pages_v" USING btree ("autosave");
  CREATE INDEX "_pages_v_rels_order_idx" ON "_pages_v_rels" USING btree ("order");
  CREATE INDEX "_pages_v_rels_parent_idx" ON "_pages_v_rels" USING btree ("parent_id");
  CREATE INDEX "_pages_v_rels_path_idx" ON "_pages_v_rels" USING btree ("path");
  CREATE INDEX "_pages_v_rels_pages_id_idx" ON "_pages_v_rels" USING btree ("pages_id");
  CREATE INDEX "_pages_v_rels_insurance_pages_id_idx" ON "_pages_v_rels" USING btree ("insurance_pages_id");
  CREATE INDEX "_pages_v_rels_carrier_pages_id_idx" ON "_pages_v_rels" USING btree ("carrier_pages_id");
  CREATE INDEX "_pages_v_rels_legal_pages_id_idx" ON "_pages_v_rels" USING btree ("legal_pages_id");
  CREATE INDEX "_pages_v_rels_authors_id_idx" ON "_pages_v_rels" USING btree ("authors_id");
  CREATE INDEX "insurance_pages_hero_section_form_order_idx" ON "insurance_pages_hero_section_form" USING btree ("_order");
  CREATE INDEX "insurance_pages_hero_section_form_parent_id_idx" ON "insurance_pages_hero_section_form" USING btree ("_parent_id");
  CREATE INDEX "insurance_pages_blocks_button_order_idx" ON "insurance_pages_blocks_button" USING btree ("_order");
  CREATE INDEX "insurance_pages_blocks_button_parent_id_idx" ON "insurance_pages_blocks_button" USING btree ("_parent_id");
  CREATE INDEX "insurance_pages_blocks_button_path_idx" ON "insurance_pages_blocks_button" USING btree ("_path");
  CREATE INDEX "insurance_pages_hero_section_hero_highlights_order_idx" ON "insurance_pages_hero_section_hero_highlights" USING btree ("_order");
  CREATE INDEX "insurance_pages_hero_section_hero_highlights_parent_id_idx" ON "insurance_pages_hero_section_hero_highlights" USING btree ("_parent_id");
  CREATE INDEX "insurance_pages_hero_section_hero_highlights_icon_idx" ON "insurance_pages_hero_section_hero_highlights" USING btree ("icon_id");
  CREATE INDEX "insurance_pages_breadcrumbs_items_order_idx" ON "insurance_pages_breadcrumbs_items" USING btree ("_order");
  CREATE INDEX "insurance_pages_breadcrumbs_items_parent_id_idx" ON "insurance_pages_breadcrumbs_items" USING btree ("_parent_id");
  CREATE INDEX "insurance_pages_b_logos_logo_carousel_item_order_idx" ON "insurance_pages_b_logos_logo_carousel_item" USING btree ("_order");
  CREATE INDEX "insurance_pages_b_logos_logo_carousel_item_parent_id_idx" ON "insurance_pages_b_logos_logo_carousel_item" USING btree ("_parent_id");
  CREATE INDEX "insurance_pages_b_logos_logo_carousel_item_image_idx" ON "insurance_pages_b_logos_logo_carousel_item" USING btree ("image_id");
  CREATE INDEX "insurance_pages_b_logos_order_idx" ON "insurance_pages_b_logos" USING btree ("_order");
  CREATE INDEX "insurance_pages_b_logos_parent_id_idx" ON "insurance_pages_b_logos" USING btree ("_parent_id");
  CREATE INDEX "insurance_pages_b_logos_path_idx" ON "insurance_pages_b_logos" USING btree ("_path");
  CREATE INDEX "insurance_pages_blocks_tabs_items_order_idx" ON "insurance_pages_blocks_tabs_items" USING btree ("_order");
  CREATE INDEX "insurance_pages_blocks_tabs_items_parent_id_idx" ON "insurance_pages_blocks_tabs_items" USING btree ("_parent_id");
  CREATE INDEX "insurance_pages_blocks_tabs_order_idx" ON "insurance_pages_blocks_tabs" USING btree ("_order");
  CREATE INDEX "insurance_pages_blocks_tabs_parent_id_idx" ON "insurance_pages_blocks_tabs" USING btree ("_parent_id");
  CREATE INDEX "insurance_pages_blocks_tabs_path_idx" ON "insurance_pages_blocks_tabs" USING btree ("_path");
  CREATE INDEX "insurance_pages_b_page_sec_order_idx" ON "insurance_pages_b_page_sec" USING btree ("_order");
  CREATE INDEX "insurance_pages_b_page_sec_parent_id_idx" ON "insurance_pages_b_page_sec" USING btree ("_parent_id");
  CREATE INDEX "insurance_pages_b_page_sec_path_idx" ON "insurance_pages_b_page_sec" USING btree ("_path");
  CREATE INDEX "insurance_pages_b_content_sec_order_idx" ON "insurance_pages_b_content_sec" USING btree ("_order");
  CREATE INDEX "insurance_pages_b_content_sec_parent_id_idx" ON "insurance_pages_b_content_sec" USING btree ("_parent_id");
  CREATE INDEX "insurance_pages_b_content_sec_path_idx" ON "insurance_pages_b_content_sec" USING btree ("_path");
  CREATE INDEX "insurance_pages_b_detailed_card_best_for_tags_order_idx" ON "insurance_pages_b_detailed_card_best_for_tags" USING btree ("_order");
  CREATE INDEX "insurance_pages_b_detailed_card_best_for_tags_parent_id_idx" ON "insurance_pages_b_detailed_card_best_for_tags" USING btree ("_parent_id");
  CREATE INDEX "insurance_pages_b_pros_cons_pros_order_idx" ON "insurance_pages_b_pros_cons_pros" USING btree ("_order");
  CREATE INDEX "insurance_pages_b_pros_cons_pros_parent_id_idx" ON "insurance_pages_b_pros_cons_pros" USING btree ("_parent_id");
  CREATE INDEX "insurance_pages_b_pros_cons_cons_order_idx" ON "insurance_pages_b_pros_cons_cons" USING btree ("_order");
  CREATE INDEX "insurance_pages_b_pros_cons_cons_parent_id_idx" ON "insurance_pages_b_pros_cons_cons" USING btree ("_parent_id");
  CREATE INDEX "insurance_pages_b_pros_cons_order_idx" ON "insurance_pages_b_pros_cons" USING btree ("_order");
  CREATE INDEX "insurance_pages_b_pros_cons_parent_id_idx" ON "insurance_pages_b_pros_cons" USING btree ("_parent_id");
  CREATE INDEX "insurance_pages_b_pros_cons_path_idx" ON "insurance_pages_b_pros_cons" USING btree ("_path");
  CREATE INDEX "insurance_pages_b_detailed_card_order_idx" ON "insurance_pages_b_detailed_card" USING btree ("_order");
  CREATE INDEX "insurance_pages_b_detailed_card_parent_id_idx" ON "insurance_pages_b_detailed_card" USING btree ("_parent_id");
  CREATE INDEX "insurance_pages_b_detailed_card_path_idx" ON "insurance_pages_b_detailed_card" USING btree ("_path");
  CREATE INDEX "insurance_pages_b_detailed_card_carrier_logo_idx" ON "insurance_pages_b_detailed_card" USING btree ("carrier_logo_id");
  CREATE INDEX "insurance_pages_b_small_card_order_idx" ON "insurance_pages_b_small_card" USING btree ("_order");
  CREATE INDEX "insurance_pages_b_small_card_parent_id_idx" ON "insurance_pages_b_small_card" USING btree ("_parent_id");
  CREATE INDEX "insurance_pages_b_small_card_path_idx" ON "insurance_pages_b_small_card" USING btree ("_path");
  CREATE INDEX "insurance_pages_b_small_card_logo_idx" ON "insurance_pages_b_small_card" USING btree ("logo_id");
  CREATE INDEX "insurance_pages_b_comparison_card_order_idx" ON "insurance_pages_b_comparison_card" USING btree ("_order");
  CREATE INDEX "insurance_pages_b_comparison_card_parent_id_idx" ON "insurance_pages_b_comparison_card" USING btree ("_parent_id");
  CREATE INDEX "insurance_pages_b_comparison_card_path_idx" ON "insurance_pages_b_comparison_card" USING btree ("_path");
  CREATE INDEX "insurance_pages_b_map_card_order_idx" ON "insurance_pages_b_map_card" USING btree ("_order");
  CREATE INDEX "insurance_pages_b_map_card_parent_id_idx" ON "insurance_pages_b_map_card" USING btree ("_parent_id");
  CREATE INDEX "insurance_pages_b_map_card_path_idx" ON "insurance_pages_b_map_card" USING btree ("_path");
  CREATE INDEX "insurance_pages_b_reviews_card_order_idx" ON "insurance_pages_b_reviews_card" USING btree ("_order");
  CREATE INDEX "insurance_pages_b_reviews_card_parent_id_idx" ON "insurance_pages_b_reviews_card" USING btree ("_parent_id");
  CREATE INDEX "insurance_pages_b_reviews_card_path_idx" ON "insurance_pages_b_reviews_card" USING btree ("_path");
  CREATE INDEX "insurance_pages_b_short_card_order_idx" ON "insurance_pages_b_short_card" USING btree ("_order");
  CREATE INDEX "insurance_pages_b_short_card_parent_id_idx" ON "insurance_pages_b_short_card" USING btree ("_parent_id");
  CREATE INDEX "insurance_pages_b_short_card_path_idx" ON "insurance_pages_b_short_card" USING btree ("_path");
  CREATE INDEX "insurance_pages_b_short_card_carrier_logo_idx" ON "insurance_pages_b_short_card" USING btree ("carrier_logo_id");
  CREATE INDEX "insurance_pages_b_small_card_grid_order_idx" ON "insurance_pages_b_small_card_grid" USING btree ("_order");
  CREATE INDEX "insurance_pages_b_small_card_grid_parent_id_idx" ON "insurance_pages_b_small_card_grid" USING btree ("_parent_id");
  CREATE INDEX "insurance_pages_b_small_card_grid_path_idx" ON "insurance_pages_b_small_card_grid" USING btree ("_path");
  CREATE INDEX "insurance_pages_b_carrier_cards_order_idx" ON "insurance_pages_b_carrier_cards" USING btree ("_order");
  CREATE INDEX "insurance_pages_b_carrier_cards_parent_id_idx" ON "insurance_pages_b_carrier_cards" USING btree ("_parent_id");
  CREATE INDEX "insurance_pages_b_carrier_cards_path_idx" ON "insurance_pages_b_carrier_cards" USING btree ("_path");
  CREATE INDEX "insurance_pages_blocks_sources_order_idx" ON "insurance_pages_blocks_sources" USING btree ("_order");
  CREATE INDEX "insurance_pages_blocks_sources_parent_id_idx" ON "insurance_pages_blocks_sources" USING btree ("_parent_id");
  CREATE INDEX "insurance_pages_blocks_sources_path_idx" ON "insurance_pages_blocks_sources" USING btree ("_path");
  CREATE INDEX "insurance_pages_content_sections_order_idx" ON "insurance_pages_content_sections" USING btree ("_order");
  CREATE INDEX "insurance_pages_content_sections_parent_id_idx" ON "insurance_pages_content_sections" USING btree ("_parent_id");
  CREATE INDEX "insurance_pages_tags_order_idx" ON "insurance_pages_tags" USING btree ("_order");
  CREATE INDEX "insurance_pages_tags_parent_id_idx" ON "insurance_pages_tags" USING btree ("_parent_id");
  CREATE INDEX "insurance_pages_slug_idx" ON "insurance_pages" USING btree ("slug");
  CREATE UNIQUE INDEX "insurance_pages_full_slug_idx" ON "insurance_pages" USING btree ("full_slug");
  CREATE INDEX "insurance_pages_hero_section_hero_section_image_idx" ON "insurance_pages" USING btree ("hero_section_image_id");
  CREATE INDEX "insurance_pages_seo_image_idx" ON "insurance_pages" USING btree ("seo_image_id");
  CREATE INDEX "insurance_pages_storyblok_uuid_idx" ON "insurance_pages" USING btree ("storyblok_uuid");
  CREATE INDEX "insurance_pages_updated_at_idx" ON "insurance_pages" USING btree ("updated_at");
  CREATE INDEX "insurance_pages_created_at_idx" ON "insurance_pages" USING btree ("created_at");
  CREATE INDEX "insurance_pages__status_idx" ON "insurance_pages" USING btree ("_status");
  CREATE INDEX "insurance_pages_texts_order_parent" ON "insurance_pages_texts" USING btree ("order","parent_id");
  CREATE INDEX "insurance_pages_rels_order_idx" ON "insurance_pages_rels" USING btree ("order");
  CREATE INDEX "insurance_pages_rels_parent_idx" ON "insurance_pages_rels" USING btree ("parent_id");
  CREATE INDEX "insurance_pages_rels_path_idx" ON "insurance_pages_rels" USING btree ("path");
  CREATE INDEX "insurance_pages_rels_pages_id_idx" ON "insurance_pages_rels" USING btree ("pages_id");
  CREATE INDEX "insurance_pages_rels_insurance_pages_id_idx" ON "insurance_pages_rels" USING btree ("insurance_pages_id");
  CREATE INDEX "insurance_pages_rels_carrier_pages_id_idx" ON "insurance_pages_rels" USING btree ("carrier_pages_id");
  CREATE INDEX "insurance_pages_rels_legal_pages_id_idx" ON "insurance_pages_rels" USING btree ("legal_pages_id");
  CREATE INDEX "insurance_pages_rels_authors_id_idx" ON "insurance_pages_rels" USING btree ("authors_id");
  CREATE INDEX "_insurance_pages_v_version_hero_section_form_order_idx" ON "_insurance_pages_v_version_hero_section_form" USING btree ("_order");
  CREATE INDEX "_insurance_pages_v_version_hero_section_form_parent_id_idx" ON "_insurance_pages_v_version_hero_section_form" USING btree ("_parent_id");
  CREATE INDEX "_insurance_pages_v_blocks_button_order_idx" ON "_insurance_pages_v_blocks_button" USING btree ("_order");
  CREATE INDEX "_insurance_pages_v_blocks_button_parent_id_idx" ON "_insurance_pages_v_blocks_button" USING btree ("_parent_id");
  CREATE INDEX "_insurance_pages_v_blocks_button_path_idx" ON "_insurance_pages_v_blocks_button" USING btree ("_path");
  CREATE INDEX "_insurance_pages_v_version_hero_section_hero_highl_31756394_idx" ON "_insurance_pages_v_version_hero_section_hero_highlights" USING btree ("_order");
  CREATE INDEX "_insurance_pages_v_version_hero_section_hero_highl_391c3a44_idx" ON "_insurance_pages_v_version_hero_section_hero_highlights" USING btree ("_parent_id");
  CREATE INDEX "_insurance_pages_v_version_hero_section_hero_highlights__idx" ON "_insurance_pages_v_version_hero_section_hero_highlights" USING btree ("icon_id");
  CREATE INDEX "_insurance_pages_v_version_breadcrumbs_items_order_idx" ON "_insurance_pages_v_version_breadcrumbs_items" USING btree ("_order");
  CREATE INDEX "_insurance_pages_v_version_breadcrumbs_items_parent_id_idx" ON "_insurance_pages_v_version_breadcrumbs_items" USING btree ("_parent_id");
  CREATE INDEX "__insurance_pages_v_b_logos_v_logo_carousel_item_order_idx" ON "__insurance_pages_v_b_logos_v_logo_carousel_item" USING btree ("_order");
  CREATE INDEX "__insurance_pages_v_b_logos_v_logo_carousel_item_parent_id_idx" ON "__insurance_pages_v_b_logos_v_logo_carousel_item" USING btree ("_parent_id");
  CREATE INDEX "__insurance_pages_v_b_logos_v_logo_carousel_item_image_idx" ON "__insurance_pages_v_b_logos_v_logo_carousel_item" USING btree ("image_id");
  CREATE INDEX "__insurance_pages_v_b_logos_v_order_idx" ON "__insurance_pages_v_b_logos_v" USING btree ("_order");
  CREATE INDEX "__insurance_pages_v_b_logos_v_parent_id_idx" ON "__insurance_pages_v_b_logos_v" USING btree ("_parent_id");
  CREATE INDEX "__insurance_pages_v_b_logos_v_path_idx" ON "__insurance_pages_v_b_logos_v" USING btree ("_path");
  CREATE INDEX "_insurance_pages_v_blocks_tabs_items_order_idx" ON "_insurance_pages_v_blocks_tabs_items" USING btree ("_order");
  CREATE INDEX "_insurance_pages_v_blocks_tabs_items_parent_id_idx" ON "_insurance_pages_v_blocks_tabs_items" USING btree ("_parent_id");
  CREATE INDEX "_insurance_pages_v_blocks_tabs_order_idx" ON "_insurance_pages_v_blocks_tabs" USING btree ("_order");
  CREATE INDEX "_insurance_pages_v_blocks_tabs_parent_id_idx" ON "_insurance_pages_v_blocks_tabs" USING btree ("_parent_id");
  CREATE INDEX "_insurance_pages_v_blocks_tabs_path_idx" ON "_insurance_pages_v_blocks_tabs" USING btree ("_path");
  CREATE INDEX "__insurance_pages_v_b_page_sec_v_order_idx" ON "__insurance_pages_v_b_page_sec_v" USING btree ("_order");
  CREATE INDEX "__insurance_pages_v_b_page_sec_v_parent_id_idx" ON "__insurance_pages_v_b_page_sec_v" USING btree ("_parent_id");
  CREATE INDEX "__insurance_pages_v_b_page_sec_v_path_idx" ON "__insurance_pages_v_b_page_sec_v" USING btree ("_path");
  CREATE INDEX "__insurance_pages_v_b_content_sec_v_order_idx" ON "__insurance_pages_v_b_content_sec_v" USING btree ("_order");
  CREATE INDEX "__insurance_pages_v_b_content_sec_v_parent_id_idx" ON "__insurance_pages_v_b_content_sec_v" USING btree ("_parent_id");
  CREATE INDEX "__insurance_pages_v_b_content_sec_v_path_idx" ON "__insurance_pages_v_b_content_sec_v" USING btree ("_path");
  CREATE INDEX "__insurance_pages_v_b_detailed_card_v_best_for_tags_order_idx" ON "__insurance_pages_v_b_detailed_card_v_best_for_tags" USING btree ("_order");
  CREATE INDEX "__insurance_pages_v_b_detailed_card_v_best_for_tag_df3b2775_idx" ON "__insurance_pages_v_b_detailed_card_v_best_for_tags" USING btree ("_parent_id");
  CREATE INDEX "__insurance_pages_v_b_pros_cons_v_pros_order_idx" ON "__insurance_pages_v_b_pros_cons_v_pros" USING btree ("_order");
  CREATE INDEX "__insurance_pages_v_b_pros_cons_v_pros_parent_id_idx" ON "__insurance_pages_v_b_pros_cons_v_pros" USING btree ("_parent_id");
  CREATE INDEX "__insurance_pages_v_b_pros_cons_v_cons_order_idx" ON "__insurance_pages_v_b_pros_cons_v_cons" USING btree ("_order");
  CREATE INDEX "__insurance_pages_v_b_pros_cons_v_cons_parent_id_idx" ON "__insurance_pages_v_b_pros_cons_v_cons" USING btree ("_parent_id");
  CREATE INDEX "__insurance_pages_v_b_pros_cons_v_order_idx" ON "__insurance_pages_v_b_pros_cons_v" USING btree ("_order");
  CREATE INDEX "__insurance_pages_v_b_pros_cons_v_parent_id_idx" ON "__insurance_pages_v_b_pros_cons_v" USING btree ("_parent_id");
  CREATE INDEX "__insurance_pages_v_b_pros_cons_v_path_idx" ON "__insurance_pages_v_b_pros_cons_v" USING btree ("_path");
  CREATE INDEX "__insurance_pages_v_b_detailed_card_v_order_idx" ON "__insurance_pages_v_b_detailed_card_v" USING btree ("_order");
  CREATE INDEX "__insurance_pages_v_b_detailed_card_v_parent_id_idx" ON "__insurance_pages_v_b_detailed_card_v" USING btree ("_parent_id");
  CREATE INDEX "__insurance_pages_v_b_detailed_card_v_path_idx" ON "__insurance_pages_v_b_detailed_card_v" USING btree ("_path");
  CREATE INDEX "__insurance_pages_v_b_detailed_card_v_carrier_logo_idx" ON "__insurance_pages_v_b_detailed_card_v" USING btree ("carrier_logo_id");
  CREATE INDEX "__insurance_pages_v_b_small_card_v_order_idx" ON "__insurance_pages_v_b_small_card_v" USING btree ("_order");
  CREATE INDEX "__insurance_pages_v_b_small_card_v_parent_id_idx" ON "__insurance_pages_v_b_small_card_v" USING btree ("_parent_id");
  CREATE INDEX "__insurance_pages_v_b_small_card_v_path_idx" ON "__insurance_pages_v_b_small_card_v" USING btree ("_path");
  CREATE INDEX "__insurance_pages_v_b_small_card_v_logo_idx" ON "__insurance_pages_v_b_small_card_v" USING btree ("logo_id");
  CREATE INDEX "__insurance_pages_v_b_comparison_card_v_order_idx" ON "__insurance_pages_v_b_comparison_card_v" USING btree ("_order");
  CREATE INDEX "__insurance_pages_v_b_comparison_card_v_parent_id_idx" ON "__insurance_pages_v_b_comparison_card_v" USING btree ("_parent_id");
  CREATE INDEX "__insurance_pages_v_b_comparison_card_v_path_idx" ON "__insurance_pages_v_b_comparison_card_v" USING btree ("_path");
  CREATE INDEX "__insurance_pages_v_b_map_card_v_order_idx" ON "__insurance_pages_v_b_map_card_v" USING btree ("_order");
  CREATE INDEX "__insurance_pages_v_b_map_card_v_parent_id_idx" ON "__insurance_pages_v_b_map_card_v" USING btree ("_parent_id");
  CREATE INDEX "__insurance_pages_v_b_map_card_v_path_idx" ON "__insurance_pages_v_b_map_card_v" USING btree ("_path");
  CREATE INDEX "__insurance_pages_v_b_reviews_card_v_order_idx" ON "__insurance_pages_v_b_reviews_card_v" USING btree ("_order");
  CREATE INDEX "__insurance_pages_v_b_reviews_card_v_parent_id_idx" ON "__insurance_pages_v_b_reviews_card_v" USING btree ("_parent_id");
  CREATE INDEX "__insurance_pages_v_b_reviews_card_v_path_idx" ON "__insurance_pages_v_b_reviews_card_v" USING btree ("_path");
  CREATE INDEX "__insurance_pages_v_b_short_card_v_order_idx" ON "__insurance_pages_v_b_short_card_v" USING btree ("_order");
  CREATE INDEX "__insurance_pages_v_b_short_card_v_parent_id_idx" ON "__insurance_pages_v_b_short_card_v" USING btree ("_parent_id");
  CREATE INDEX "__insurance_pages_v_b_short_card_v_path_idx" ON "__insurance_pages_v_b_short_card_v" USING btree ("_path");
  CREATE INDEX "__insurance_pages_v_b_short_card_v_carrier_logo_idx" ON "__insurance_pages_v_b_short_card_v" USING btree ("carrier_logo_id");
  CREATE INDEX "__insurance_pages_v_b_small_card_grid_v_order_idx" ON "__insurance_pages_v_b_small_card_grid_v" USING btree ("_order");
  CREATE INDEX "__insurance_pages_v_b_small_card_grid_v_parent_id_idx" ON "__insurance_pages_v_b_small_card_grid_v" USING btree ("_parent_id");
  CREATE INDEX "__insurance_pages_v_b_small_card_grid_v_path_idx" ON "__insurance_pages_v_b_small_card_grid_v" USING btree ("_path");
  CREATE INDEX "__insurance_pages_v_b_carrier_cards_v_order_idx" ON "__insurance_pages_v_b_carrier_cards_v" USING btree ("_order");
  CREATE INDEX "__insurance_pages_v_b_carrier_cards_v_parent_id_idx" ON "__insurance_pages_v_b_carrier_cards_v" USING btree ("_parent_id");
  CREATE INDEX "__insurance_pages_v_b_carrier_cards_v_path_idx" ON "__insurance_pages_v_b_carrier_cards_v" USING btree ("_path");
  CREATE INDEX "_insurance_pages_v_blocks_sources_order_idx" ON "_insurance_pages_v_blocks_sources" USING btree ("_order");
  CREATE INDEX "_insurance_pages_v_blocks_sources_parent_id_idx" ON "_insurance_pages_v_blocks_sources" USING btree ("_parent_id");
  CREATE INDEX "_insurance_pages_v_blocks_sources_path_idx" ON "_insurance_pages_v_blocks_sources" USING btree ("_path");
  CREATE INDEX "_insurance_pages_v_version_content_sections_order_idx" ON "_insurance_pages_v_version_content_sections" USING btree ("_order");
  CREATE INDEX "_insurance_pages_v_version_content_sections_parent_id_idx" ON "_insurance_pages_v_version_content_sections" USING btree ("_parent_id");
  CREATE INDEX "_insurance_pages_v_version_tags_order_idx" ON "_insurance_pages_v_version_tags" USING btree ("_order");
  CREATE INDEX "_insurance_pages_v_version_tags_parent_id_idx" ON "_insurance_pages_v_version_tags" USING btree ("_parent_id");
  CREATE INDEX "_insurance_pages_v_parent_idx" ON "_insurance_pages_v" USING btree ("parent_id");
  CREATE INDEX "_insurance_pages_v_version_version_slug_idx" ON "_insurance_pages_v" USING btree ("version_slug");
  CREATE INDEX "_insurance_pages_v_version_version_full_slug_idx" ON "_insurance_pages_v" USING btree ("version_full_slug");
  CREATE INDEX "_insurance_pages_v_version_hero_section_version_hero_sec_idx" ON "_insurance_pages_v" USING btree ("version_hero_section_image_id");
  CREATE INDEX "_insurance_pages_v_version_version_seo_image_idx" ON "_insurance_pages_v" USING btree ("version_seo_image_id");
  CREATE INDEX "_insurance_pages_v_version_version_storyblok_uuid_idx" ON "_insurance_pages_v" USING btree ("version_storyblok_uuid");
  CREATE INDEX "_insurance_pages_v_version_version_updated_at_idx" ON "_insurance_pages_v" USING btree ("version_updated_at");
  CREATE INDEX "_insurance_pages_v_version_version_created_at_idx" ON "_insurance_pages_v" USING btree ("version_created_at");
  CREATE INDEX "_insurance_pages_v_version_version__status_idx" ON "_insurance_pages_v" USING btree ("version__status");
  CREATE INDEX "_insurance_pages_v_created_at_idx" ON "_insurance_pages_v" USING btree ("created_at");
  CREATE INDEX "_insurance_pages_v_updated_at_idx" ON "_insurance_pages_v" USING btree ("updated_at");
  CREATE INDEX "_insurance_pages_v_latest_idx" ON "_insurance_pages_v" USING btree ("latest");
  CREATE INDEX "_insurance_pages_v_autosave_idx" ON "_insurance_pages_v" USING btree ("autosave");
  CREATE INDEX "_insurance_pages_v_texts_order_parent" ON "_insurance_pages_v_texts" USING btree ("order","parent_id");
  CREATE INDEX "_insurance_pages_v_rels_order_idx" ON "_insurance_pages_v_rels" USING btree ("order");
  CREATE INDEX "_insurance_pages_v_rels_parent_idx" ON "_insurance_pages_v_rels" USING btree ("parent_id");
  CREATE INDEX "_insurance_pages_v_rels_path_idx" ON "_insurance_pages_v_rels" USING btree ("path");
  CREATE INDEX "_insurance_pages_v_rels_pages_id_idx" ON "_insurance_pages_v_rels" USING btree ("pages_id");
  CREATE INDEX "_insurance_pages_v_rels_insurance_pages_id_idx" ON "_insurance_pages_v_rels" USING btree ("insurance_pages_id");
  CREATE INDEX "_insurance_pages_v_rels_carrier_pages_id_idx" ON "_insurance_pages_v_rels" USING btree ("carrier_pages_id");
  CREATE INDEX "_insurance_pages_v_rels_legal_pages_id_idx" ON "_insurance_pages_v_rels" USING btree ("legal_pages_id");
  CREATE INDEX "_insurance_pages_v_rels_authors_id_idx" ON "_insurance_pages_v_rels" USING btree ("authors_id");
  CREATE INDEX "carrier_pages_hero_section_form_order_idx" ON "carrier_pages_hero_section_form" USING btree ("_order");
  CREATE INDEX "carrier_pages_hero_section_form_parent_id_idx" ON "carrier_pages_hero_section_form" USING btree ("_parent_id");
  CREATE INDEX "carrier_pages_blocks_button_order_idx" ON "carrier_pages_blocks_button" USING btree ("_order");
  CREATE INDEX "carrier_pages_blocks_button_parent_id_idx" ON "carrier_pages_blocks_button" USING btree ("_parent_id");
  CREATE INDEX "carrier_pages_blocks_button_path_idx" ON "carrier_pages_blocks_button" USING btree ("_path");
  CREATE INDEX "carrier_pages_hero_section_hero_highlights_order_idx" ON "carrier_pages_hero_section_hero_highlights" USING btree ("_order");
  CREATE INDEX "carrier_pages_hero_section_hero_highlights_parent_id_idx" ON "carrier_pages_hero_section_hero_highlights" USING btree ("_parent_id");
  CREATE INDEX "carrier_pages_hero_section_hero_highlights_icon_idx" ON "carrier_pages_hero_section_hero_highlights" USING btree ("icon_id");
  CREATE INDEX "carrier_pages_breadcrumbs_items_order_idx" ON "carrier_pages_breadcrumbs_items" USING btree ("_order");
  CREATE INDEX "carrier_pages_breadcrumbs_items_parent_id_idx" ON "carrier_pages_breadcrumbs_items" USING btree ("_parent_id");
  CREATE INDEX "carrier_pages_b_logos_logo_carousel_item_order_idx" ON "carrier_pages_b_logos_logo_carousel_item" USING btree ("_order");
  CREATE INDEX "carrier_pages_b_logos_logo_carousel_item_parent_id_idx" ON "carrier_pages_b_logos_logo_carousel_item" USING btree ("_parent_id");
  CREATE INDEX "carrier_pages_b_logos_logo_carousel_item_image_idx" ON "carrier_pages_b_logos_logo_carousel_item" USING btree ("image_id");
  CREATE INDEX "carrier_pages_b_logos_order_idx" ON "carrier_pages_b_logos" USING btree ("_order");
  CREATE INDEX "carrier_pages_b_logos_parent_id_idx" ON "carrier_pages_b_logos" USING btree ("_parent_id");
  CREATE INDEX "carrier_pages_b_logos_path_idx" ON "carrier_pages_b_logos" USING btree ("_path");
  CREATE INDEX "carrier_pages_blocks_tabs_items_order_idx" ON "carrier_pages_blocks_tabs_items" USING btree ("_order");
  CREATE INDEX "carrier_pages_blocks_tabs_items_parent_id_idx" ON "carrier_pages_blocks_tabs_items" USING btree ("_parent_id");
  CREATE INDEX "carrier_pages_blocks_tabs_order_idx" ON "carrier_pages_blocks_tabs" USING btree ("_order");
  CREATE INDEX "carrier_pages_blocks_tabs_parent_id_idx" ON "carrier_pages_blocks_tabs" USING btree ("_parent_id");
  CREATE INDEX "carrier_pages_blocks_tabs_path_idx" ON "carrier_pages_blocks_tabs" USING btree ("_path");
  CREATE INDEX "carrier_pages_b_page_sec_order_idx" ON "carrier_pages_b_page_sec" USING btree ("_order");
  CREATE INDEX "carrier_pages_b_page_sec_parent_id_idx" ON "carrier_pages_b_page_sec" USING btree ("_parent_id");
  CREATE INDEX "carrier_pages_b_page_sec_path_idx" ON "carrier_pages_b_page_sec" USING btree ("_path");
  CREATE INDEX "carrier_pages_b_content_sec_order_idx" ON "carrier_pages_b_content_sec" USING btree ("_order");
  CREATE INDEX "carrier_pages_b_content_sec_parent_id_idx" ON "carrier_pages_b_content_sec" USING btree ("_parent_id");
  CREATE INDEX "carrier_pages_b_content_sec_path_idx" ON "carrier_pages_b_content_sec" USING btree ("_path");
  CREATE INDEX "carrier_pages_b_detailed_card_best_for_tags_order_idx" ON "carrier_pages_b_detailed_card_best_for_tags" USING btree ("_order");
  CREATE INDEX "carrier_pages_b_detailed_card_best_for_tags_parent_id_idx" ON "carrier_pages_b_detailed_card_best_for_tags" USING btree ("_parent_id");
  CREATE INDEX "carrier_pages_b_pros_cons_pros_order_idx" ON "carrier_pages_b_pros_cons_pros" USING btree ("_order");
  CREATE INDEX "carrier_pages_b_pros_cons_pros_parent_id_idx" ON "carrier_pages_b_pros_cons_pros" USING btree ("_parent_id");
  CREATE INDEX "carrier_pages_b_pros_cons_cons_order_idx" ON "carrier_pages_b_pros_cons_cons" USING btree ("_order");
  CREATE INDEX "carrier_pages_b_pros_cons_cons_parent_id_idx" ON "carrier_pages_b_pros_cons_cons" USING btree ("_parent_id");
  CREATE INDEX "carrier_pages_b_pros_cons_order_idx" ON "carrier_pages_b_pros_cons" USING btree ("_order");
  CREATE INDEX "carrier_pages_b_pros_cons_parent_id_idx" ON "carrier_pages_b_pros_cons" USING btree ("_parent_id");
  CREATE INDEX "carrier_pages_b_pros_cons_path_idx" ON "carrier_pages_b_pros_cons" USING btree ("_path");
  CREATE INDEX "carrier_pages_b_detailed_card_order_idx" ON "carrier_pages_b_detailed_card" USING btree ("_order");
  CREATE INDEX "carrier_pages_b_detailed_card_parent_id_idx" ON "carrier_pages_b_detailed_card" USING btree ("_parent_id");
  CREATE INDEX "carrier_pages_b_detailed_card_path_idx" ON "carrier_pages_b_detailed_card" USING btree ("_path");
  CREATE INDEX "carrier_pages_b_detailed_card_carrier_logo_idx" ON "carrier_pages_b_detailed_card" USING btree ("carrier_logo_id");
  CREATE INDEX "carrier_pages_b_small_card_order_idx" ON "carrier_pages_b_small_card" USING btree ("_order");
  CREATE INDEX "carrier_pages_b_small_card_parent_id_idx" ON "carrier_pages_b_small_card" USING btree ("_parent_id");
  CREATE INDEX "carrier_pages_b_small_card_path_idx" ON "carrier_pages_b_small_card" USING btree ("_path");
  CREATE INDEX "carrier_pages_b_small_card_logo_idx" ON "carrier_pages_b_small_card" USING btree ("logo_id");
  CREATE INDEX "carrier_pages_b_comparison_card_order_idx" ON "carrier_pages_b_comparison_card" USING btree ("_order");
  CREATE INDEX "carrier_pages_b_comparison_card_parent_id_idx" ON "carrier_pages_b_comparison_card" USING btree ("_parent_id");
  CREATE INDEX "carrier_pages_b_comparison_card_path_idx" ON "carrier_pages_b_comparison_card" USING btree ("_path");
  CREATE INDEX "carrier_pages_b_map_card_order_idx" ON "carrier_pages_b_map_card" USING btree ("_order");
  CREATE INDEX "carrier_pages_b_map_card_parent_id_idx" ON "carrier_pages_b_map_card" USING btree ("_parent_id");
  CREATE INDEX "carrier_pages_b_map_card_path_idx" ON "carrier_pages_b_map_card" USING btree ("_path");
  CREATE INDEX "carrier_pages_b_reviews_card_order_idx" ON "carrier_pages_b_reviews_card" USING btree ("_order");
  CREATE INDEX "carrier_pages_b_reviews_card_parent_id_idx" ON "carrier_pages_b_reviews_card" USING btree ("_parent_id");
  CREATE INDEX "carrier_pages_b_reviews_card_path_idx" ON "carrier_pages_b_reviews_card" USING btree ("_path");
  CREATE INDEX "carrier_pages_b_short_card_order_idx" ON "carrier_pages_b_short_card" USING btree ("_order");
  CREATE INDEX "carrier_pages_b_short_card_parent_id_idx" ON "carrier_pages_b_short_card" USING btree ("_parent_id");
  CREATE INDEX "carrier_pages_b_short_card_path_idx" ON "carrier_pages_b_short_card" USING btree ("_path");
  CREATE INDEX "carrier_pages_b_short_card_carrier_logo_idx" ON "carrier_pages_b_short_card" USING btree ("carrier_logo_id");
  CREATE INDEX "carrier_pages_b_small_card_grid_order_idx" ON "carrier_pages_b_small_card_grid" USING btree ("_order");
  CREATE INDEX "carrier_pages_b_small_card_grid_parent_id_idx" ON "carrier_pages_b_small_card_grid" USING btree ("_parent_id");
  CREATE INDEX "carrier_pages_b_small_card_grid_path_idx" ON "carrier_pages_b_small_card_grid" USING btree ("_path");
  CREATE INDEX "carrier_pages_b_carrier_cards_order_idx" ON "carrier_pages_b_carrier_cards" USING btree ("_order");
  CREATE INDEX "carrier_pages_b_carrier_cards_parent_id_idx" ON "carrier_pages_b_carrier_cards" USING btree ("_parent_id");
  CREATE INDEX "carrier_pages_b_carrier_cards_path_idx" ON "carrier_pages_b_carrier_cards" USING btree ("_path");
  CREATE INDEX "carrier_pages_blocks_sources_order_idx" ON "carrier_pages_blocks_sources" USING btree ("_order");
  CREATE INDEX "carrier_pages_blocks_sources_parent_id_idx" ON "carrier_pages_blocks_sources" USING btree ("_parent_id");
  CREATE INDEX "carrier_pages_blocks_sources_path_idx" ON "carrier_pages_blocks_sources" USING btree ("_path");
  CREATE INDEX "carrier_pages_content_sections_order_idx" ON "carrier_pages_content_sections" USING btree ("_order");
  CREATE INDEX "carrier_pages_content_sections_parent_id_idx" ON "carrier_pages_content_sections" USING btree ("_parent_id");
  CREATE INDEX "carrier_pages_tags_order_idx" ON "carrier_pages_tags" USING btree ("_order");
  CREATE INDEX "carrier_pages_tags_parent_id_idx" ON "carrier_pages_tags" USING btree ("_parent_id");
  CREATE INDEX "carrier_pages_slug_idx" ON "carrier_pages" USING btree ("slug");
  CREATE UNIQUE INDEX "carrier_pages_full_slug_idx" ON "carrier_pages" USING btree ("full_slug");
  CREATE INDEX "carrier_pages_hero_section_hero_section_image_idx" ON "carrier_pages" USING btree ("hero_section_image_id");
  CREATE INDEX "carrier_pages_seo_image_idx" ON "carrier_pages" USING btree ("seo_image_id");
  CREATE INDEX "carrier_pages_storyblok_uuid_idx" ON "carrier_pages" USING btree ("storyblok_uuid");
  CREATE INDEX "carrier_pages_updated_at_idx" ON "carrier_pages" USING btree ("updated_at");
  CREATE INDEX "carrier_pages_created_at_idx" ON "carrier_pages" USING btree ("created_at");
  CREATE INDEX "carrier_pages__status_idx" ON "carrier_pages" USING btree ("_status");
  CREATE INDEX "carrier_pages_texts_order_parent" ON "carrier_pages_texts" USING btree ("order","parent_id");
  CREATE INDEX "carrier_pages_rels_order_idx" ON "carrier_pages_rels" USING btree ("order");
  CREATE INDEX "carrier_pages_rels_parent_idx" ON "carrier_pages_rels" USING btree ("parent_id");
  CREATE INDEX "carrier_pages_rels_path_idx" ON "carrier_pages_rels" USING btree ("path");
  CREATE INDEX "carrier_pages_rels_pages_id_idx" ON "carrier_pages_rels" USING btree ("pages_id");
  CREATE INDEX "carrier_pages_rels_insurance_pages_id_idx" ON "carrier_pages_rels" USING btree ("insurance_pages_id");
  CREATE INDEX "carrier_pages_rels_carrier_pages_id_idx" ON "carrier_pages_rels" USING btree ("carrier_pages_id");
  CREATE INDEX "carrier_pages_rels_legal_pages_id_idx" ON "carrier_pages_rels" USING btree ("legal_pages_id");
  CREATE INDEX "carrier_pages_rels_authors_id_idx" ON "carrier_pages_rels" USING btree ("authors_id");
  CREATE INDEX "_carrier_pages_v_version_hero_section_form_order_idx" ON "_carrier_pages_v_version_hero_section_form" USING btree ("_order");
  CREATE INDEX "_carrier_pages_v_version_hero_section_form_parent_id_idx" ON "_carrier_pages_v_version_hero_section_form" USING btree ("_parent_id");
  CREATE INDEX "_carrier_pages_v_blocks_button_order_idx" ON "_carrier_pages_v_blocks_button" USING btree ("_order");
  CREATE INDEX "_carrier_pages_v_blocks_button_parent_id_idx" ON "_carrier_pages_v_blocks_button" USING btree ("_parent_id");
  CREATE INDEX "_carrier_pages_v_blocks_button_path_idx" ON "_carrier_pages_v_blocks_button" USING btree ("_path");
  CREATE INDEX "_carrier_pages_v_version_hero_section_hero_highlights_order_idx" ON "_carrier_pages_v_version_hero_section_hero_highlights" USING btree ("_order");
  CREATE INDEX "_carrier_pages_v_version_hero_section_hero_highlig_885a9520_idx" ON "_carrier_pages_v_version_hero_section_hero_highlights" USING btree ("_parent_id");
  CREATE INDEX "_carrier_pages_v_version_hero_section_hero_highlights_ic_idx" ON "_carrier_pages_v_version_hero_section_hero_highlights" USING btree ("icon_id");
  CREATE INDEX "_carrier_pages_v_version_breadcrumbs_items_order_idx" ON "_carrier_pages_v_version_breadcrumbs_items" USING btree ("_order");
  CREATE INDEX "_carrier_pages_v_version_breadcrumbs_items_parent_id_idx" ON "_carrier_pages_v_version_breadcrumbs_items" USING btree ("_parent_id");
  CREATE INDEX "__carrier_pages_v_b_logos_v_logo_carousel_item_order_idx" ON "__carrier_pages_v_b_logos_v_logo_carousel_item" USING btree ("_order");
  CREATE INDEX "__carrier_pages_v_b_logos_v_logo_carousel_item_parent_id_idx" ON "__carrier_pages_v_b_logos_v_logo_carousel_item" USING btree ("_parent_id");
  CREATE INDEX "__carrier_pages_v_b_logos_v_logo_carousel_item_image_idx" ON "__carrier_pages_v_b_logos_v_logo_carousel_item" USING btree ("image_id");
  CREATE INDEX "__carrier_pages_v_b_logos_v_order_idx" ON "__carrier_pages_v_b_logos_v" USING btree ("_order");
  CREATE INDEX "__carrier_pages_v_b_logos_v_parent_id_idx" ON "__carrier_pages_v_b_logos_v" USING btree ("_parent_id");
  CREATE INDEX "__carrier_pages_v_b_logos_v_path_idx" ON "__carrier_pages_v_b_logos_v" USING btree ("_path");
  CREATE INDEX "_carrier_pages_v_blocks_tabs_items_order_idx" ON "_carrier_pages_v_blocks_tabs_items" USING btree ("_order");
  CREATE INDEX "_carrier_pages_v_blocks_tabs_items_parent_id_idx" ON "_carrier_pages_v_blocks_tabs_items" USING btree ("_parent_id");
  CREATE INDEX "_carrier_pages_v_blocks_tabs_order_idx" ON "_carrier_pages_v_blocks_tabs" USING btree ("_order");
  CREATE INDEX "_carrier_pages_v_blocks_tabs_parent_id_idx" ON "_carrier_pages_v_blocks_tabs" USING btree ("_parent_id");
  CREATE INDEX "_carrier_pages_v_blocks_tabs_path_idx" ON "_carrier_pages_v_blocks_tabs" USING btree ("_path");
  CREATE INDEX "__carrier_pages_v_b_page_sec_v_order_idx" ON "__carrier_pages_v_b_page_sec_v" USING btree ("_order");
  CREATE INDEX "__carrier_pages_v_b_page_sec_v_parent_id_idx" ON "__carrier_pages_v_b_page_sec_v" USING btree ("_parent_id");
  CREATE INDEX "__carrier_pages_v_b_page_sec_v_path_idx" ON "__carrier_pages_v_b_page_sec_v" USING btree ("_path");
  CREATE INDEX "__carrier_pages_v_b_content_sec_v_order_idx" ON "__carrier_pages_v_b_content_sec_v" USING btree ("_order");
  CREATE INDEX "__carrier_pages_v_b_content_sec_v_parent_id_idx" ON "__carrier_pages_v_b_content_sec_v" USING btree ("_parent_id");
  CREATE INDEX "__carrier_pages_v_b_content_sec_v_path_idx" ON "__carrier_pages_v_b_content_sec_v" USING btree ("_path");
  CREATE INDEX "__carrier_pages_v_b_detailed_card_v_best_for_tags_order_idx" ON "__carrier_pages_v_b_detailed_card_v_best_for_tags" USING btree ("_order");
  CREATE INDEX "__carrier_pages_v_b_detailed_card_v_best_for_tags_parent_id_idx" ON "__carrier_pages_v_b_detailed_card_v_best_for_tags" USING btree ("_parent_id");
  CREATE INDEX "__carrier_pages_v_b_pros_cons_v_pros_order_idx" ON "__carrier_pages_v_b_pros_cons_v_pros" USING btree ("_order");
  CREATE INDEX "__carrier_pages_v_b_pros_cons_v_pros_parent_id_idx" ON "__carrier_pages_v_b_pros_cons_v_pros" USING btree ("_parent_id");
  CREATE INDEX "__carrier_pages_v_b_pros_cons_v_cons_order_idx" ON "__carrier_pages_v_b_pros_cons_v_cons" USING btree ("_order");
  CREATE INDEX "__carrier_pages_v_b_pros_cons_v_cons_parent_id_idx" ON "__carrier_pages_v_b_pros_cons_v_cons" USING btree ("_parent_id");
  CREATE INDEX "__carrier_pages_v_b_pros_cons_v_order_idx" ON "__carrier_pages_v_b_pros_cons_v" USING btree ("_order");
  CREATE INDEX "__carrier_pages_v_b_pros_cons_v_parent_id_idx" ON "__carrier_pages_v_b_pros_cons_v" USING btree ("_parent_id");
  CREATE INDEX "__carrier_pages_v_b_pros_cons_v_path_idx" ON "__carrier_pages_v_b_pros_cons_v" USING btree ("_path");
  CREATE INDEX "__carrier_pages_v_b_detailed_card_v_order_idx" ON "__carrier_pages_v_b_detailed_card_v" USING btree ("_order");
  CREATE INDEX "__carrier_pages_v_b_detailed_card_v_parent_id_idx" ON "__carrier_pages_v_b_detailed_card_v" USING btree ("_parent_id");
  CREATE INDEX "__carrier_pages_v_b_detailed_card_v_path_idx" ON "__carrier_pages_v_b_detailed_card_v" USING btree ("_path");
  CREATE INDEX "__carrier_pages_v_b_detailed_card_v_carrier_logo_idx" ON "__carrier_pages_v_b_detailed_card_v" USING btree ("carrier_logo_id");
  CREATE INDEX "__carrier_pages_v_b_small_card_v_order_idx" ON "__carrier_pages_v_b_small_card_v" USING btree ("_order");
  CREATE INDEX "__carrier_pages_v_b_small_card_v_parent_id_idx" ON "__carrier_pages_v_b_small_card_v" USING btree ("_parent_id");
  CREATE INDEX "__carrier_pages_v_b_small_card_v_path_idx" ON "__carrier_pages_v_b_small_card_v" USING btree ("_path");
  CREATE INDEX "__carrier_pages_v_b_small_card_v_logo_idx" ON "__carrier_pages_v_b_small_card_v" USING btree ("logo_id");
  CREATE INDEX "__carrier_pages_v_b_comparison_card_v_order_idx" ON "__carrier_pages_v_b_comparison_card_v" USING btree ("_order");
  CREATE INDEX "__carrier_pages_v_b_comparison_card_v_parent_id_idx" ON "__carrier_pages_v_b_comparison_card_v" USING btree ("_parent_id");
  CREATE INDEX "__carrier_pages_v_b_comparison_card_v_path_idx" ON "__carrier_pages_v_b_comparison_card_v" USING btree ("_path");
  CREATE INDEX "__carrier_pages_v_b_map_card_v_order_idx" ON "__carrier_pages_v_b_map_card_v" USING btree ("_order");
  CREATE INDEX "__carrier_pages_v_b_map_card_v_parent_id_idx" ON "__carrier_pages_v_b_map_card_v" USING btree ("_parent_id");
  CREATE INDEX "__carrier_pages_v_b_map_card_v_path_idx" ON "__carrier_pages_v_b_map_card_v" USING btree ("_path");
  CREATE INDEX "__carrier_pages_v_b_reviews_card_v_order_idx" ON "__carrier_pages_v_b_reviews_card_v" USING btree ("_order");
  CREATE INDEX "__carrier_pages_v_b_reviews_card_v_parent_id_idx" ON "__carrier_pages_v_b_reviews_card_v" USING btree ("_parent_id");
  CREATE INDEX "__carrier_pages_v_b_reviews_card_v_path_idx" ON "__carrier_pages_v_b_reviews_card_v" USING btree ("_path");
  CREATE INDEX "__carrier_pages_v_b_short_card_v_order_idx" ON "__carrier_pages_v_b_short_card_v" USING btree ("_order");
  CREATE INDEX "__carrier_pages_v_b_short_card_v_parent_id_idx" ON "__carrier_pages_v_b_short_card_v" USING btree ("_parent_id");
  CREATE INDEX "__carrier_pages_v_b_short_card_v_path_idx" ON "__carrier_pages_v_b_short_card_v" USING btree ("_path");
  CREATE INDEX "__carrier_pages_v_b_short_card_v_carrier_logo_idx" ON "__carrier_pages_v_b_short_card_v" USING btree ("carrier_logo_id");
  CREATE INDEX "__carrier_pages_v_b_small_card_grid_v_order_idx" ON "__carrier_pages_v_b_small_card_grid_v" USING btree ("_order");
  CREATE INDEX "__carrier_pages_v_b_small_card_grid_v_parent_id_idx" ON "__carrier_pages_v_b_small_card_grid_v" USING btree ("_parent_id");
  CREATE INDEX "__carrier_pages_v_b_small_card_grid_v_path_idx" ON "__carrier_pages_v_b_small_card_grid_v" USING btree ("_path");
  CREATE INDEX "__carrier_pages_v_b_carrier_cards_v_order_idx" ON "__carrier_pages_v_b_carrier_cards_v" USING btree ("_order");
  CREATE INDEX "__carrier_pages_v_b_carrier_cards_v_parent_id_idx" ON "__carrier_pages_v_b_carrier_cards_v" USING btree ("_parent_id");
  CREATE INDEX "__carrier_pages_v_b_carrier_cards_v_path_idx" ON "__carrier_pages_v_b_carrier_cards_v" USING btree ("_path");
  CREATE INDEX "_carrier_pages_v_blocks_sources_order_idx" ON "_carrier_pages_v_blocks_sources" USING btree ("_order");
  CREATE INDEX "_carrier_pages_v_blocks_sources_parent_id_idx" ON "_carrier_pages_v_blocks_sources" USING btree ("_parent_id");
  CREATE INDEX "_carrier_pages_v_blocks_sources_path_idx" ON "_carrier_pages_v_blocks_sources" USING btree ("_path");
  CREATE INDEX "_carrier_pages_v_version_content_sections_order_idx" ON "_carrier_pages_v_version_content_sections" USING btree ("_order");
  CREATE INDEX "_carrier_pages_v_version_content_sections_parent_id_idx" ON "_carrier_pages_v_version_content_sections" USING btree ("_parent_id");
  CREATE INDEX "_carrier_pages_v_version_tags_order_idx" ON "_carrier_pages_v_version_tags" USING btree ("_order");
  CREATE INDEX "_carrier_pages_v_version_tags_parent_id_idx" ON "_carrier_pages_v_version_tags" USING btree ("_parent_id");
  CREATE INDEX "_carrier_pages_v_parent_idx" ON "_carrier_pages_v" USING btree ("parent_id");
  CREATE INDEX "_carrier_pages_v_version_version_slug_idx" ON "_carrier_pages_v" USING btree ("version_slug");
  CREATE INDEX "_carrier_pages_v_version_version_full_slug_idx" ON "_carrier_pages_v" USING btree ("version_full_slug");
  CREATE INDEX "_carrier_pages_v_version_hero_section_version_hero_secti_idx" ON "_carrier_pages_v" USING btree ("version_hero_section_image_id");
  CREATE INDEX "_carrier_pages_v_version_version_seo_image_idx" ON "_carrier_pages_v" USING btree ("version_seo_image_id");
  CREATE INDEX "_carrier_pages_v_version_version_storyblok_uuid_idx" ON "_carrier_pages_v" USING btree ("version_storyblok_uuid");
  CREATE INDEX "_carrier_pages_v_version_version_updated_at_idx" ON "_carrier_pages_v" USING btree ("version_updated_at");
  CREATE INDEX "_carrier_pages_v_version_version_created_at_idx" ON "_carrier_pages_v" USING btree ("version_created_at");
  CREATE INDEX "_carrier_pages_v_version_version__status_idx" ON "_carrier_pages_v" USING btree ("version__status");
  CREATE INDEX "_carrier_pages_v_created_at_idx" ON "_carrier_pages_v" USING btree ("created_at");
  CREATE INDEX "_carrier_pages_v_updated_at_idx" ON "_carrier_pages_v" USING btree ("updated_at");
  CREATE INDEX "_carrier_pages_v_latest_idx" ON "_carrier_pages_v" USING btree ("latest");
  CREATE INDEX "_carrier_pages_v_autosave_idx" ON "_carrier_pages_v" USING btree ("autosave");
  CREATE INDEX "_carrier_pages_v_texts_order_parent" ON "_carrier_pages_v_texts" USING btree ("order","parent_id");
  CREATE INDEX "_carrier_pages_v_rels_order_idx" ON "_carrier_pages_v_rels" USING btree ("order");
  CREATE INDEX "_carrier_pages_v_rels_parent_idx" ON "_carrier_pages_v_rels" USING btree ("parent_id");
  CREATE INDEX "_carrier_pages_v_rels_path_idx" ON "_carrier_pages_v_rels" USING btree ("path");
  CREATE INDEX "_carrier_pages_v_rels_pages_id_idx" ON "_carrier_pages_v_rels" USING btree ("pages_id");
  CREATE INDEX "_carrier_pages_v_rels_insurance_pages_id_idx" ON "_carrier_pages_v_rels" USING btree ("insurance_pages_id");
  CREATE INDEX "_carrier_pages_v_rels_carrier_pages_id_idx" ON "_carrier_pages_v_rels" USING btree ("carrier_pages_id");
  CREATE INDEX "_carrier_pages_v_rels_legal_pages_id_idx" ON "_carrier_pages_v_rels" USING btree ("legal_pages_id");
  CREATE INDEX "_carrier_pages_v_rels_authors_id_idx" ON "_carrier_pages_v_rels" USING btree ("authors_id");
  CREATE INDEX "legal_pages_slug_idx" ON "legal_pages" USING btree ("slug");
  CREATE UNIQUE INDEX "legal_pages_full_slug_idx" ON "legal_pages" USING btree ("full_slug");
  CREATE INDEX "legal_pages_seo_image_idx" ON "legal_pages" USING btree ("seo_image_id");
  CREATE INDEX "legal_pages_storyblok_uuid_idx" ON "legal_pages" USING btree ("storyblok_uuid");
  CREATE INDEX "legal_pages_updated_at_idx" ON "legal_pages" USING btree ("updated_at");
  CREATE INDEX "legal_pages_created_at_idx" ON "legal_pages" USING btree ("created_at");
  CREATE INDEX "legal_pages__status_idx" ON "legal_pages" USING btree ("_status");
  CREATE INDEX "_legal_pages_v_parent_idx" ON "_legal_pages_v" USING btree ("parent_id");
  CREATE INDEX "_legal_pages_v_version_version_slug_idx" ON "_legal_pages_v" USING btree ("version_slug");
  CREATE INDEX "_legal_pages_v_version_version_full_slug_idx" ON "_legal_pages_v" USING btree ("version_full_slug");
  CREATE INDEX "_legal_pages_v_version_version_seo_image_idx" ON "_legal_pages_v" USING btree ("version_seo_image_id");
  CREATE INDEX "_legal_pages_v_version_version_storyblok_uuid_idx" ON "_legal_pages_v" USING btree ("version_storyblok_uuid");
  CREATE INDEX "_legal_pages_v_version_version_updated_at_idx" ON "_legal_pages_v" USING btree ("version_updated_at");
  CREATE INDEX "_legal_pages_v_version_version_created_at_idx" ON "_legal_pages_v" USING btree ("version_created_at");
  CREATE INDEX "_legal_pages_v_version_version__status_idx" ON "_legal_pages_v" USING btree ("version__status");
  CREATE INDEX "_legal_pages_v_created_at_idx" ON "_legal_pages_v" USING btree ("created_at");
  CREATE INDEX "_legal_pages_v_updated_at_idx" ON "_legal_pages_v" USING btree ("updated_at");
  CREATE INDEX "_legal_pages_v_latest_idx" ON "_legal_pages_v" USING btree ("latest");
  CREATE INDEX "_legal_pages_v_autosave_idx" ON "_legal_pages_v" USING btree ("autosave");
  CREATE INDEX "authors_slug_idx" ON "authors" USING btree ("slug");
  CREATE UNIQUE INDEX "authors_full_slug_idx" ON "authors" USING btree ("full_slug");
  CREATE INDEX "authors_profile_image_idx" ON "authors" USING btree ("profile_image_id");
  CREATE INDEX "authors_storyblok_uuid_idx" ON "authors" USING btree ("storyblok_uuid");
  CREATE INDEX "authors_updated_at_idx" ON "authors" USING btree ("updated_at");
  CREATE INDEX "authors_created_at_idx" ON "authors" USING btree ("created_at");
  CREATE INDEX "authors__status_idx" ON "authors" USING btree ("_status");
  CREATE INDEX "authors_rels_order_idx" ON "authors_rels" USING btree ("order");
  CREATE INDEX "authors_rels_parent_idx" ON "authors_rels" USING btree ("parent_id");
  CREATE INDEX "authors_rels_path_idx" ON "authors_rels" USING btree ("path");
  CREATE INDEX "authors_rels_pages_id_idx" ON "authors_rels" USING btree ("pages_id");
  CREATE INDEX "authors_rels_insurance_pages_id_idx" ON "authors_rels" USING btree ("insurance_pages_id");
  CREATE INDEX "authors_rels_carrier_pages_id_idx" ON "authors_rels" USING btree ("carrier_pages_id");
  CREATE INDEX "authors_rels_legal_pages_id_idx" ON "authors_rels" USING btree ("legal_pages_id");
  CREATE INDEX "authors_rels_authors_id_idx" ON "authors_rels" USING btree ("authors_id");
  CREATE INDEX "_authors_v_parent_idx" ON "_authors_v" USING btree ("parent_id");
  CREATE INDEX "_authors_v_version_version_slug_idx" ON "_authors_v" USING btree ("version_slug");
  CREATE INDEX "_authors_v_version_version_full_slug_idx" ON "_authors_v" USING btree ("version_full_slug");
  CREATE INDEX "_authors_v_version_version_profile_image_idx" ON "_authors_v" USING btree ("version_profile_image_id");
  CREATE INDEX "_authors_v_version_version_storyblok_uuid_idx" ON "_authors_v" USING btree ("version_storyblok_uuid");
  CREATE INDEX "_authors_v_version_version_updated_at_idx" ON "_authors_v" USING btree ("version_updated_at");
  CREATE INDEX "_authors_v_version_version_created_at_idx" ON "_authors_v" USING btree ("version_created_at");
  CREATE INDEX "_authors_v_version_version__status_idx" ON "_authors_v" USING btree ("version__status");
  CREATE INDEX "_authors_v_created_at_idx" ON "_authors_v" USING btree ("created_at");
  CREATE INDEX "_authors_v_updated_at_idx" ON "_authors_v" USING btree ("updated_at");
  CREATE INDEX "_authors_v_latest_idx" ON "_authors_v" USING btree ("latest");
  CREATE INDEX "_authors_v_autosave_idx" ON "_authors_v" USING btree ("autosave");
  CREATE INDEX "_authors_v_rels_order_idx" ON "_authors_v_rels" USING btree ("order");
  CREATE INDEX "_authors_v_rels_parent_idx" ON "_authors_v_rels" USING btree ("parent_id");
  CREATE INDEX "_authors_v_rels_path_idx" ON "_authors_v_rels" USING btree ("path");
  CREATE INDEX "_authors_v_rels_pages_id_idx" ON "_authors_v_rels" USING btree ("pages_id");
  CREATE INDEX "_authors_v_rels_insurance_pages_id_idx" ON "_authors_v_rels" USING btree ("insurance_pages_id");
  CREATE INDEX "_authors_v_rels_carrier_pages_id_idx" ON "_authors_v_rels" USING btree ("carrier_pages_id");
  CREATE INDEX "_authors_v_rels_legal_pages_id_idx" ON "_authors_v_rels" USING btree ("legal_pages_id");
  CREATE INDEX "_authors_v_rels_authors_id_idx" ON "_authors_v_rels" USING btree ("authors_id");
  CREATE INDEX "media_storyblok_asset_id_idx" ON "media" USING btree ("storyblok_asset_id");
  CREATE INDEX "media_updated_at_idx" ON "media" USING btree ("updated_at");
  CREATE INDEX "media_created_at_idx" ON "media" USING btree ("created_at");
  CREATE UNIQUE INDEX "media_filename_idx" ON "media" USING btree ("filename");
  CREATE INDEX "users_sessions_order_idx" ON "users_sessions" USING btree ("_order");
  CREATE INDEX "users_sessions_parent_id_idx" ON "users_sessions" USING btree ("_parent_id");
  CREATE INDEX "users_updated_at_idx" ON "users" USING btree ("updated_at");
  CREATE INDEX "users_created_at_idx" ON "users" USING btree ("created_at");
  CREATE UNIQUE INDEX "users_email_idx" ON "users" USING btree ("email");
  CREATE UNIQUE INDEX "payload_kv_key_idx" ON "payload_kv" USING btree ("key");
  CREATE INDEX "payload_locked_documents_global_slug_idx" ON "payload_locked_documents" USING btree ("global_slug");
  CREATE INDEX "payload_locked_documents_updated_at_idx" ON "payload_locked_documents" USING btree ("updated_at");
  CREATE INDEX "payload_locked_documents_created_at_idx" ON "payload_locked_documents" USING btree ("created_at");
  CREATE INDEX "payload_locked_documents_rels_order_idx" ON "payload_locked_documents_rels" USING btree ("order");
  CREATE INDEX "payload_locked_documents_rels_parent_idx" ON "payload_locked_documents_rels" USING btree ("parent_id");
  CREATE INDEX "payload_locked_documents_rels_path_idx" ON "payload_locked_documents_rels" USING btree ("path");
  CREATE INDEX "payload_locked_documents_rels_pages_id_idx" ON "payload_locked_documents_rels" USING btree ("pages_id");
  CREATE INDEX "payload_locked_documents_rels_insurance_pages_id_idx" ON "payload_locked_documents_rels" USING btree ("insurance_pages_id");
  CREATE INDEX "payload_locked_documents_rels_carrier_pages_id_idx" ON "payload_locked_documents_rels" USING btree ("carrier_pages_id");
  CREATE INDEX "payload_locked_documents_rels_legal_pages_id_idx" ON "payload_locked_documents_rels" USING btree ("legal_pages_id");
  CREATE INDEX "payload_locked_documents_rels_authors_id_idx" ON "payload_locked_documents_rels" USING btree ("authors_id");
  CREATE INDEX "payload_locked_documents_rels_media_id_idx" ON "payload_locked_documents_rels" USING btree ("media_id");
  CREATE INDEX "payload_locked_documents_rels_users_id_idx" ON "payload_locked_documents_rels" USING btree ("users_id");
  CREATE INDEX "payload_preferences_key_idx" ON "payload_preferences" USING btree ("key");
  CREATE INDEX "payload_preferences_updated_at_idx" ON "payload_preferences" USING btree ("updated_at");
  CREATE INDEX "payload_preferences_created_at_idx" ON "payload_preferences" USING btree ("created_at");
  CREATE INDEX "payload_preferences_rels_order_idx" ON "payload_preferences_rels" USING btree ("order");
  CREATE INDEX "payload_preferences_rels_parent_idx" ON "payload_preferences_rels" USING btree ("parent_id");
  CREATE INDEX "payload_preferences_rels_path_idx" ON "payload_preferences_rels" USING btree ("path");
  CREATE INDEX "payload_preferences_rels_users_id_idx" ON "payload_preferences_rels" USING btree ("users_id");
  CREATE INDEX "payload_migrations_updated_at_idx" ON "payload_migrations" USING btree ("updated_at");
  CREATE INDEX "payload_migrations_created_at_idx" ON "payload_migrations" USING btree ("created_at");
  CREATE INDEX "nav_mega_cols_links_order_idx" ON "nav_mega_cols_links" USING btree ("_order");
  CREATE INDEX "nav_mega_cols_links_parent_id_idx" ON "nav_mega_cols_links" USING btree ("_parent_id");
  CREATE INDEX "nav_mega_cols_order_idx" ON "nav_mega_cols" USING btree ("_order");
  CREATE INDEX "nav_mega_cols_parent_id_idx" ON "nav_mega_cols" USING btree ("_parent_id");
  CREATE INDEX "nav_mega_promo_order_idx" ON "nav_mega_promo" USING btree ("_order");
  CREATE INDEX "nav_mega_promo_parent_id_idx" ON "nav_mega_promo" USING btree ("_parent_id");
  CREATE INDEX "nav_mega_promo_image_idx" ON "nav_mega_promo" USING btree ("image_id");
  CREATE INDEX "nav_mega_order_idx" ON "nav_mega" USING btree ("_order");
  CREATE INDEX "nav_mega_parent_id_idx" ON "nav_mega" USING btree ("_parent_id");
  CREATE INDEX "nav_menu_order_idx" ON "nav_menu" USING btree ("_order");
  CREATE INDEX "nav_menu_parent_id_idx" ON "nav_menu" USING btree ("_parent_id");
  CREATE INDEX "nav_footer_cols_links_order_idx" ON "nav_footer_cols_links" USING btree ("_order");
  CREATE INDEX "nav_footer_cols_links_parent_id_idx" ON "nav_footer_cols_links" USING btree ("_parent_id");
  CREATE INDEX "nav_footer_cols_order_idx" ON "nav_footer_cols" USING btree ("_order");
  CREATE INDEX "nav_footer_cols_parent_id_idx" ON "nav_footer_cols" USING btree ("_parent_id");
  CREATE INDEX "nav_footer_legal_order_idx" ON "nav_footer_legal" USING btree ("_order");
  CREATE INDEX "nav_footer_legal_parent_id_idx" ON "nav_footer_legal" USING btree ("_parent_id");
  CREATE INDEX "site_navigation_logo_idx" ON "site_navigation" USING btree ("logo_id");
  CREATE INDEX "site_navigation_main_footer_main_footer_logo_idx" ON "site_navigation" USING btree ("main_footer_logo_id");
  CREATE INDEX "site_navigation__status_idx" ON "site_navigation" USING btree ("_status");
  CREATE INDEX "site_navigation_rels_order_idx" ON "site_navigation_rels" USING btree ("order");
  CREATE INDEX "site_navigation_rels_parent_idx" ON "site_navigation_rels" USING btree ("parent_id");
  CREATE INDEX "site_navigation_rels_path_idx" ON "site_navigation_rels" USING btree ("path");
  CREATE INDEX "site_navigation_rels_pages_id_idx" ON "site_navigation_rels" USING btree ("pages_id");
  CREATE INDEX "site_navigation_rels_insurance_pages_id_idx" ON "site_navigation_rels" USING btree ("insurance_pages_id");
  CREATE INDEX "site_navigation_rels_carrier_pages_id_idx" ON "site_navigation_rels" USING btree ("carrier_pages_id");
  CREATE INDEX "site_navigation_rels_legal_pages_id_idx" ON "site_navigation_rels" USING btree ("legal_pages_id");
  CREATE INDEX "site_navigation_rels_authors_id_idx" ON "site_navigation_rels" USING btree ("authors_id");
  CREATE INDEX "_nav_mega_cols_links_v_order_idx" ON "_nav_mega_cols_links_v" USING btree ("_order");
  CREATE INDEX "_nav_mega_cols_links_v_parent_id_idx" ON "_nav_mega_cols_links_v" USING btree ("_parent_id");
  CREATE INDEX "_nav_mega_cols_v_order_idx" ON "_nav_mega_cols_v" USING btree ("_order");
  CREATE INDEX "_nav_mega_cols_v_parent_id_idx" ON "_nav_mega_cols_v" USING btree ("_parent_id");
  CREATE INDEX "_nav_mega_promo_v_order_idx" ON "_nav_mega_promo_v" USING btree ("_order");
  CREATE INDEX "_nav_mega_promo_v_parent_id_idx" ON "_nav_mega_promo_v" USING btree ("_parent_id");
  CREATE INDEX "_nav_mega_promo_v_image_idx" ON "_nav_mega_promo_v" USING btree ("image_id");
  CREATE INDEX "_nav_mega_v_order_idx" ON "_nav_mega_v" USING btree ("_order");
  CREATE INDEX "_nav_mega_v_parent_id_idx" ON "_nav_mega_v" USING btree ("_parent_id");
  CREATE INDEX "_nav_menu_v_order_idx" ON "_nav_menu_v" USING btree ("_order");
  CREATE INDEX "_nav_menu_v_parent_id_idx" ON "_nav_menu_v" USING btree ("_parent_id");
  CREATE INDEX "_nav_footer_cols_links_v_order_idx" ON "_nav_footer_cols_links_v" USING btree ("_order");
  CREATE INDEX "_nav_footer_cols_links_v_parent_id_idx" ON "_nav_footer_cols_links_v" USING btree ("_parent_id");
  CREATE INDEX "_nav_footer_cols_v_order_idx" ON "_nav_footer_cols_v" USING btree ("_order");
  CREATE INDEX "_nav_footer_cols_v_parent_id_idx" ON "_nav_footer_cols_v" USING btree ("_parent_id");
  CREATE INDEX "_nav_footer_legal_v_order_idx" ON "_nav_footer_legal_v" USING btree ("_order");
  CREATE INDEX "_nav_footer_legal_v_parent_id_idx" ON "_nav_footer_legal_v" USING btree ("_parent_id");
  CREATE INDEX "_site_navigation_v_version_version_logo_idx" ON "_site_navigation_v" USING btree ("version_logo_id");
  CREATE INDEX "_site_navigation_v_version_main_footer_version_main_foot_idx" ON "_site_navigation_v" USING btree ("version_main_footer_logo_id");
  CREATE INDEX "_site_navigation_v_version_version__status_idx" ON "_site_navigation_v" USING btree ("version__status");
  CREATE INDEX "_site_navigation_v_created_at_idx" ON "_site_navigation_v" USING btree ("created_at");
  CREATE INDEX "_site_navigation_v_updated_at_idx" ON "_site_navigation_v" USING btree ("updated_at");
  CREATE INDEX "_site_navigation_v_latest_idx" ON "_site_navigation_v" USING btree ("latest");
  CREATE INDEX "_site_navigation_v_rels_order_idx" ON "_site_navigation_v_rels" USING btree ("order");
  CREATE INDEX "_site_navigation_v_rels_parent_idx" ON "_site_navigation_v_rels" USING btree ("parent_id");
  CREATE INDEX "_site_navigation_v_rels_path_idx" ON "_site_navigation_v_rels" USING btree ("path");
  CREATE INDEX "_site_navigation_v_rels_pages_id_idx" ON "_site_navigation_v_rels" USING btree ("pages_id");
  CREATE INDEX "_site_navigation_v_rels_insurance_pages_id_idx" ON "_site_navigation_v_rels" USING btree ("insurance_pages_id");
  CREATE INDEX "_site_navigation_v_rels_carrier_pages_id_idx" ON "_site_navigation_v_rels" USING btree ("carrier_pages_id");
  CREATE INDEX "_site_navigation_v_rels_legal_pages_id_idx" ON "_site_navigation_v_rels" USING btree ("legal_pages_id");
  CREATE INDEX "_site_navigation_v_rels_authors_id_idx" ON "_site_navigation_v_rels" USING btree ("authors_id");
  CREATE INDEX "site_schema_contact_point_block_order_idx" ON "site_schema_contact_point_block" USING btree ("_order");
  CREATE INDEX "site_schema_contact_point_block_parent_id_idx" ON "site_schema_contact_point_block" USING btree ("_parent_id");
  CREATE INDEX "site_schema_founder_block_order_idx" ON "site_schema_founder_block" USING btree ("_order");
  CREATE INDEX "site_schema_founder_block_parent_id_idx" ON "site_schema_founder_block" USING btree ("_parent_id");
  CREATE INDEX "site_schema_same_as_block_order_idx" ON "site_schema_same_as_block" USING btree ("_order");
  CREATE INDEX "site_schema_same_as_block_parent_id_idx" ON "site_schema_same_as_block" USING btree ("_parent_id");
  CREATE INDEX "site_schema_logo_idx" ON "site_schema" USING btree ("logo_id");
  CREATE INDEX "site_schema__status_idx" ON "site_schema" USING btree ("_status");
  CREATE INDEX "_site_schema_v_version_contact_point_block_order_idx" ON "_site_schema_v_version_contact_point_block" USING btree ("_order");
  CREATE INDEX "_site_schema_v_version_contact_point_block_parent_id_idx" ON "_site_schema_v_version_contact_point_block" USING btree ("_parent_id");
  CREATE INDEX "_site_schema_v_version_founder_block_order_idx" ON "_site_schema_v_version_founder_block" USING btree ("_order");
  CREATE INDEX "_site_schema_v_version_founder_block_parent_id_idx" ON "_site_schema_v_version_founder_block" USING btree ("_parent_id");
  CREATE INDEX "_site_schema_v_version_same_as_block_order_idx" ON "_site_schema_v_version_same_as_block" USING btree ("_order");
  CREATE INDEX "_site_schema_v_version_same_as_block_parent_id_idx" ON "_site_schema_v_version_same_as_block" USING btree ("_parent_id");
  CREATE INDEX "_site_schema_v_version_version_logo_idx" ON "_site_schema_v" USING btree ("version_logo_id");
  CREATE INDEX "_site_schema_v_version_version__status_idx" ON "_site_schema_v" USING btree ("version__status");
  CREATE INDEX "_site_schema_v_created_at_idx" ON "_site_schema_v" USING btree ("created_at");
  CREATE INDEX "_site_schema_v_updated_at_idx" ON "_site_schema_v" USING btree ("updated_at");
  CREATE INDEX "_site_schema_v_latest_idx" ON "_site_schema_v" USING btree ("latest");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "pages_hero_section_form" CASCADE;
  DROP TABLE "pages_blocks_button" CASCADE;
  DROP TABLE "pages_hero_section_hero_highlights" CASCADE;
  DROP TABLE "pages_breadcrumbs_items" CASCADE;
  DROP TABLE "pages_b_home_hero" CASCADE;
  DROP TABLE "pages_b_logos_logo_carousel_item" CASCADE;
  DROP TABLE "pages_b_logos" CASCADE;
  DROP TABLE "pages_blocks_tabs_items" CASCADE;
  DROP TABLE "pages_blocks_tabs" CASCADE;
  DROP TABLE "pages_b_page_sec" CASCADE;
  DROP TABLE "about_secs_items" CASCADE;
  DROP TABLE "about_secs" CASCADE;
  DROP TABLE "pages_article_listing" CASCADE;
  DROP TABLE "pages" CASCADE;
  DROP TABLE "pages_rels" CASCADE;
  DROP TABLE "_pages_v_version_hero_section_form" CASCADE;
  DROP TABLE "_pages_v_blocks_button" CASCADE;
  DROP TABLE "_pages_v_version_hero_section_hero_highlights" CASCADE;
  DROP TABLE "_pages_v_version_breadcrumbs_items" CASCADE;
  DROP TABLE "__pages_v_b_home_hero_v" CASCADE;
  DROP TABLE "__pages_v_b_logos_v_logo_carousel_item" CASCADE;
  DROP TABLE "__pages_v_b_logos_v" CASCADE;
  DROP TABLE "_pages_v_blocks_tabs_items" CASCADE;
  DROP TABLE "_pages_v_blocks_tabs" CASCADE;
  DROP TABLE "__pages_v_b_page_sec_v" CASCADE;
  DROP TABLE "_about_secs_items_v" CASCADE;
  DROP TABLE "_about_secs_v" CASCADE;
  DROP TABLE "_pages_v_version_article_listing" CASCADE;
  DROP TABLE "_pages_v" CASCADE;
  DROP TABLE "_pages_v_rels" CASCADE;
  DROP TABLE "insurance_pages_hero_section_form" CASCADE;
  DROP TABLE "insurance_pages_blocks_button" CASCADE;
  DROP TABLE "insurance_pages_hero_section_hero_highlights" CASCADE;
  DROP TABLE "insurance_pages_breadcrumbs_items" CASCADE;
  DROP TABLE "insurance_pages_b_logos_logo_carousel_item" CASCADE;
  DROP TABLE "insurance_pages_b_logos" CASCADE;
  DROP TABLE "insurance_pages_blocks_tabs_items" CASCADE;
  DROP TABLE "insurance_pages_blocks_tabs" CASCADE;
  DROP TABLE "insurance_pages_b_page_sec" CASCADE;
  DROP TABLE "insurance_pages_b_content_sec" CASCADE;
  DROP TABLE "insurance_pages_b_detailed_card_best_for_tags" CASCADE;
  DROP TABLE "insurance_pages_b_pros_cons_pros" CASCADE;
  DROP TABLE "insurance_pages_b_pros_cons_cons" CASCADE;
  DROP TABLE "insurance_pages_b_pros_cons" CASCADE;
  DROP TABLE "insurance_pages_b_detailed_card" CASCADE;
  DROP TABLE "insurance_pages_b_small_card" CASCADE;
  DROP TABLE "insurance_pages_b_comparison_card" CASCADE;
  DROP TABLE "insurance_pages_b_map_card" CASCADE;
  DROP TABLE "insurance_pages_b_reviews_card" CASCADE;
  DROP TABLE "insurance_pages_b_short_card" CASCADE;
  DROP TABLE "insurance_pages_b_small_card_grid" CASCADE;
  DROP TABLE "insurance_pages_b_carrier_cards" CASCADE;
  DROP TABLE "insurance_pages_blocks_sources" CASCADE;
  DROP TABLE "insurance_pages_content_sections" CASCADE;
  DROP TABLE "insurance_pages_tags" CASCADE;
  DROP TABLE "insurance_pages" CASCADE;
  DROP TABLE "insurance_pages_texts" CASCADE;
  DROP TABLE "insurance_pages_rels" CASCADE;
  DROP TABLE "_insurance_pages_v_version_hero_section_form" CASCADE;
  DROP TABLE "_insurance_pages_v_blocks_button" CASCADE;
  DROP TABLE "_insurance_pages_v_version_hero_section_hero_highlights" CASCADE;
  DROP TABLE "_insurance_pages_v_version_breadcrumbs_items" CASCADE;
  DROP TABLE "__insurance_pages_v_b_logos_v_logo_carousel_item" CASCADE;
  DROP TABLE "__insurance_pages_v_b_logos_v" CASCADE;
  DROP TABLE "_insurance_pages_v_blocks_tabs_items" CASCADE;
  DROP TABLE "_insurance_pages_v_blocks_tabs" CASCADE;
  DROP TABLE "__insurance_pages_v_b_page_sec_v" CASCADE;
  DROP TABLE "__insurance_pages_v_b_content_sec_v" CASCADE;
  DROP TABLE "__insurance_pages_v_b_detailed_card_v_best_for_tags" CASCADE;
  DROP TABLE "__insurance_pages_v_b_pros_cons_v_pros" CASCADE;
  DROP TABLE "__insurance_pages_v_b_pros_cons_v_cons" CASCADE;
  DROP TABLE "__insurance_pages_v_b_pros_cons_v" CASCADE;
  DROP TABLE "__insurance_pages_v_b_detailed_card_v" CASCADE;
  DROP TABLE "__insurance_pages_v_b_small_card_v" CASCADE;
  DROP TABLE "__insurance_pages_v_b_comparison_card_v" CASCADE;
  DROP TABLE "__insurance_pages_v_b_map_card_v" CASCADE;
  DROP TABLE "__insurance_pages_v_b_reviews_card_v" CASCADE;
  DROP TABLE "__insurance_pages_v_b_short_card_v" CASCADE;
  DROP TABLE "__insurance_pages_v_b_small_card_grid_v" CASCADE;
  DROP TABLE "__insurance_pages_v_b_carrier_cards_v" CASCADE;
  DROP TABLE "_insurance_pages_v_blocks_sources" CASCADE;
  DROP TABLE "_insurance_pages_v_version_content_sections" CASCADE;
  DROP TABLE "_insurance_pages_v_version_tags" CASCADE;
  DROP TABLE "_insurance_pages_v" CASCADE;
  DROP TABLE "_insurance_pages_v_texts" CASCADE;
  DROP TABLE "_insurance_pages_v_rels" CASCADE;
  DROP TABLE "carrier_pages_hero_section_form" CASCADE;
  DROP TABLE "carrier_pages_blocks_button" CASCADE;
  DROP TABLE "carrier_pages_hero_section_hero_highlights" CASCADE;
  DROP TABLE "carrier_pages_breadcrumbs_items" CASCADE;
  DROP TABLE "carrier_pages_b_logos_logo_carousel_item" CASCADE;
  DROP TABLE "carrier_pages_b_logos" CASCADE;
  DROP TABLE "carrier_pages_blocks_tabs_items" CASCADE;
  DROP TABLE "carrier_pages_blocks_tabs" CASCADE;
  DROP TABLE "carrier_pages_b_page_sec" CASCADE;
  DROP TABLE "carrier_pages_b_content_sec" CASCADE;
  DROP TABLE "carrier_pages_b_detailed_card_best_for_tags" CASCADE;
  DROP TABLE "carrier_pages_b_pros_cons_pros" CASCADE;
  DROP TABLE "carrier_pages_b_pros_cons_cons" CASCADE;
  DROP TABLE "carrier_pages_b_pros_cons" CASCADE;
  DROP TABLE "carrier_pages_b_detailed_card" CASCADE;
  DROP TABLE "carrier_pages_b_small_card" CASCADE;
  DROP TABLE "carrier_pages_b_comparison_card" CASCADE;
  DROP TABLE "carrier_pages_b_map_card" CASCADE;
  DROP TABLE "carrier_pages_b_reviews_card" CASCADE;
  DROP TABLE "carrier_pages_b_short_card" CASCADE;
  DROP TABLE "carrier_pages_b_small_card_grid" CASCADE;
  DROP TABLE "carrier_pages_b_carrier_cards" CASCADE;
  DROP TABLE "carrier_pages_blocks_sources" CASCADE;
  DROP TABLE "carrier_pages_content_sections" CASCADE;
  DROP TABLE "carrier_pages_tags" CASCADE;
  DROP TABLE "carrier_pages" CASCADE;
  DROP TABLE "carrier_pages_texts" CASCADE;
  DROP TABLE "carrier_pages_rels" CASCADE;
  DROP TABLE "_carrier_pages_v_version_hero_section_form" CASCADE;
  DROP TABLE "_carrier_pages_v_blocks_button" CASCADE;
  DROP TABLE "_carrier_pages_v_version_hero_section_hero_highlights" CASCADE;
  DROP TABLE "_carrier_pages_v_version_breadcrumbs_items" CASCADE;
  DROP TABLE "__carrier_pages_v_b_logos_v_logo_carousel_item" CASCADE;
  DROP TABLE "__carrier_pages_v_b_logos_v" CASCADE;
  DROP TABLE "_carrier_pages_v_blocks_tabs_items" CASCADE;
  DROP TABLE "_carrier_pages_v_blocks_tabs" CASCADE;
  DROP TABLE "__carrier_pages_v_b_page_sec_v" CASCADE;
  DROP TABLE "__carrier_pages_v_b_content_sec_v" CASCADE;
  DROP TABLE "__carrier_pages_v_b_detailed_card_v_best_for_tags" CASCADE;
  DROP TABLE "__carrier_pages_v_b_pros_cons_v_pros" CASCADE;
  DROP TABLE "__carrier_pages_v_b_pros_cons_v_cons" CASCADE;
  DROP TABLE "__carrier_pages_v_b_pros_cons_v" CASCADE;
  DROP TABLE "__carrier_pages_v_b_detailed_card_v" CASCADE;
  DROP TABLE "__carrier_pages_v_b_small_card_v" CASCADE;
  DROP TABLE "__carrier_pages_v_b_comparison_card_v" CASCADE;
  DROP TABLE "__carrier_pages_v_b_map_card_v" CASCADE;
  DROP TABLE "__carrier_pages_v_b_reviews_card_v" CASCADE;
  DROP TABLE "__carrier_pages_v_b_short_card_v" CASCADE;
  DROP TABLE "__carrier_pages_v_b_small_card_grid_v" CASCADE;
  DROP TABLE "__carrier_pages_v_b_carrier_cards_v" CASCADE;
  DROP TABLE "_carrier_pages_v_blocks_sources" CASCADE;
  DROP TABLE "_carrier_pages_v_version_content_sections" CASCADE;
  DROP TABLE "_carrier_pages_v_version_tags" CASCADE;
  DROP TABLE "_carrier_pages_v" CASCADE;
  DROP TABLE "_carrier_pages_v_texts" CASCADE;
  DROP TABLE "_carrier_pages_v_rels" CASCADE;
  DROP TABLE "legal_pages" CASCADE;
  DROP TABLE "_legal_pages_v" CASCADE;
  DROP TABLE "authors" CASCADE;
  DROP TABLE "authors_rels" CASCADE;
  DROP TABLE "_authors_v" CASCADE;
  DROP TABLE "_authors_v_rels" CASCADE;
  DROP TABLE "media" CASCADE;
  DROP TABLE "users_sessions" CASCADE;
  DROP TABLE "users" CASCADE;
  DROP TABLE "payload_kv" CASCADE;
  DROP TABLE "payload_locked_documents" CASCADE;
  DROP TABLE "payload_locked_documents_rels" CASCADE;
  DROP TABLE "payload_preferences" CASCADE;
  DROP TABLE "payload_preferences_rels" CASCADE;
  DROP TABLE "payload_migrations" CASCADE;
  DROP TABLE "nav_mega_cols_links" CASCADE;
  DROP TABLE "nav_mega_cols" CASCADE;
  DROP TABLE "nav_mega_promo" CASCADE;
  DROP TABLE "nav_mega" CASCADE;
  DROP TABLE "nav_menu" CASCADE;
  DROP TABLE "nav_footer_cols_links" CASCADE;
  DROP TABLE "nav_footer_cols" CASCADE;
  DROP TABLE "nav_footer_legal" CASCADE;
  DROP TABLE "site_navigation" CASCADE;
  DROP TABLE "site_navigation_rels" CASCADE;
  DROP TABLE "_nav_mega_cols_links_v" CASCADE;
  DROP TABLE "_nav_mega_cols_v" CASCADE;
  DROP TABLE "_nav_mega_promo_v" CASCADE;
  DROP TABLE "_nav_mega_v" CASCADE;
  DROP TABLE "_nav_menu_v" CASCADE;
  DROP TABLE "_nav_footer_cols_links_v" CASCADE;
  DROP TABLE "_nav_footer_cols_v" CASCADE;
  DROP TABLE "_nav_footer_legal_v" CASCADE;
  DROP TABLE "_site_navigation_v" CASCADE;
  DROP TABLE "_site_navigation_v_rels" CASCADE;
  DROP TABLE "site_schema_contact_point_block" CASCADE;
  DROP TABLE "site_schema_founder_block" CASCADE;
  DROP TABLE "site_schema_same_as_block" CASCADE;
  DROP TABLE "site_schema" CASCADE;
  DROP TABLE "_site_schema_v_version_contact_point_block" CASCADE;
  DROP TABLE "_site_schema_v_version_founder_block" CASCADE;
  DROP TABLE "_site_schema_v_version_same_as_block" CASCADE;
  DROP TABLE "_site_schema_v" CASCADE;
  DROP TYPE "public"."enum_pages_blocks_button_button_url_type";
  DROP TYPE "public"."enum_pages_blocks_button_variant";
  DROP TYPE "public"."enum_pages_blocks_button_button_width";
  DROP TYPE "public"."enum_pages_breadcrumbs_items_link_type";
  DROP TYPE "public"."enum_pages_b_logos_vertical";
  DROP TYPE "public"."enum_pages_b_page_sec_bg_color";
  DROP TYPE "public"."enum_pages_b_page_sec_padding";
  DROP TYPE "public"."enum_about_secs_items_headline_size";
  DROP TYPE "public"."enum_about_secs_items_text_align";
  DROP TYPE "public"."enum_about_secs_type";
  DROP TYPE "public"."enum_about_secs_layout";
  DROP TYPE "public"."enum_about_secs_bg_color";
  DROP TYPE "public"."enum_pages_article_listing_layout";
  DROP TYPE "public"."enum_pages_page_type";
  DROP TYPE "public"."enum_pages_hero_section_hero_type";
  DROP TYPE "public"."enum_pages_hero_section_hero_style";
  DROP TYPE "public"."enum_pages_hero_section_cta_type";
  DROP TYPE "public"."enum_pages_breadcrumbs_position";
  DROP TYPE "public"."enum_pages_layout";
  DROP TYPE "public"."enum_pages_product_type";
  DROP TYPE "public"."enum_pages_status";
  DROP TYPE "public"."enum__pages_v_blocks_button_button_url_type";
  DROP TYPE "public"."enum__pages_v_blocks_button_variant";
  DROP TYPE "public"."enum__pages_v_blocks_button_button_width";
  DROP TYPE "public"."enum__pages_v_version_breadcrumbs_items_link_type";
  DROP TYPE "public"."enum___pages_v_b_logos_v_vertical";
  DROP TYPE "public"."enum___pages_v_b_page_sec_v_bg_color";
  DROP TYPE "public"."enum___pages_v_b_page_sec_v_padding";
  DROP TYPE "public"."enum__about_secs_items_v_headline_size";
  DROP TYPE "public"."enum__about_secs_items_v_text_align";
  DROP TYPE "public"."enum__about_secs_v_type";
  DROP TYPE "public"."enum__about_secs_v_layout";
  DROP TYPE "public"."enum__about_secs_v_bg_color";
  DROP TYPE "public"."enum__pages_v_version_article_listing_layout";
  DROP TYPE "public"."enum__pages_v_version_page_type";
  DROP TYPE "public"."enum__pages_v_version_hero_section_hero_type";
  DROP TYPE "public"."enum__pages_v_version_hero_section_hero_style";
  DROP TYPE "public"."enum__pages_v_version_hero_section_cta_type";
  DROP TYPE "public"."enum__pages_v_version_breadcrumbs_position";
  DROP TYPE "public"."enum__pages_v_version_layout";
  DROP TYPE "public"."enum__pages_v_version_product_type";
  DROP TYPE "public"."enum__pages_v_version_status";
  DROP TYPE "public"."enum_insurance_pages_blocks_button_button_url_type";
  DROP TYPE "public"."enum_insurance_pages_blocks_button_variant";
  DROP TYPE "public"."enum_insurance_pages_blocks_button_button_width";
  DROP TYPE "public"."enum_insurance_pages_breadcrumbs_items_link_type";
  DROP TYPE "public"."enum_insurance_pages_b_logos_vertical";
  DROP TYPE "public"."enum_insurance_pages_b_page_sec_bg_color";
  DROP TYPE "public"."enum_insurance_pages_b_page_sec_padding";
  DROP TYPE "public"."enum_insurance_pages_b_detailed_card_carrier_config_vertical";
  DROP TYPE "public"."enum_insurance_pages_b_small_card_carrier_name_vertical";
  DROP TYPE "public"."enum_insurance_pages_b_small_card_button_u_r_l_type";
  DROP TYPE "public"."enum_insurance_pages_b_comparison_card_comparsion_items__t8vhgs";
  DROP TYPE "public"."enum_insurance_pages_b_map_card_carrier_config_vertical";
  DROP TYPE "public"."enum_insurance_pages_b_reviews_card_carrier_config_vertical";
  DROP TYPE "public"."enum_insurance_pages_b_short_card_carrier_config_vertical";
  DROP TYPE "public"."enum_insurance_pages_content_sections_bg_color";
  DROP TYPE "public"."enum_insurance_pages_content_sections_padding";
  DROP TYPE "public"."enum_insurance_pages_hero_section_hero_type";
  DROP TYPE "public"."enum_insurance_pages_hero_section_hero_style";
  DROP TYPE "public"."enum_insurance_pages_hero_section_cta_type";
  DROP TYPE "public"."enum_insurance_pages_breadcrumbs_position";
  DROP TYPE "public"."enum_insurance_pages_product_type";
  DROP TYPE "public"."enum_insurance_pages_layout";
  DROP TYPE "public"."enum_insurance_pages_page_type";
  DROP TYPE "public"."enum_insurance_pages_related_mode";
  DROP TYPE "public"."enum_insurance_pages_related_card_layout";
  DROP TYPE "public"."enum_insurance_pages_status";
  DROP TYPE "public"."enum__insurance_pages_v_blocks_button_button_url_type";
  DROP TYPE "public"."enum__insurance_pages_v_blocks_button_variant";
  DROP TYPE "public"."enum__insurance_pages_v_blocks_button_button_width";
  DROP TYPE "public"."enum__insurance_pages_v_version_breadcrumbs_items_link_type";
  DROP TYPE "public"."enum___insurance_pages_v_b_logos_v_vertical";
  DROP TYPE "public"."enum___insurance_pages_v_b_page_sec_v_bg_color";
  DROP TYPE "public"."enum___insurance_pages_v_b_page_sec_v_padding";
  DROP TYPE "public"."enum___insurance_pages_v_b_detailed_card_v_carrier_conf_1lmackm";
  DROP TYPE "public"."enum___insurance_pages_v_b_small_card_v_carrier_name_vertical";
  DROP TYPE "public"."enum___insurance_pages_v_b_small_card_v_button_u_r_l_type";
  DROP TYPE "public"."enum___insurance_pages_v_b_comparison_card_v_comparsion__rzhsoy";
  DROP TYPE "public"."enum___insurance_pages_v_b_map_card_v_carrier_config_vertical";
  DROP TYPE "public"."enum___insurance_pages_v_b_reviews_card_v_carrier_confi_1ghmp8v";
  DROP TYPE "public"."enum___insurance_pages_v_b_short_card_v_carrier_config_vertical";
  DROP TYPE "public"."enum__insurance_pages_v_version_content_sections_bg_color";
  DROP TYPE "public"."enum__insurance_pages_v_version_content_sections_padding";
  DROP TYPE "public"."enum__insurance_pages_v_version_hero_section_hero_type";
  DROP TYPE "public"."enum__insurance_pages_v_version_hero_section_hero_style";
  DROP TYPE "public"."enum__insurance_pages_v_version_hero_section_cta_type";
  DROP TYPE "public"."enum__insurance_pages_v_version_breadcrumbs_position";
  DROP TYPE "public"."enum__insurance_pages_v_version_product_type";
  DROP TYPE "public"."enum__insurance_pages_v_version_layout";
  DROP TYPE "public"."enum__insurance_pages_v_version_page_type";
  DROP TYPE "public"."enum__insurance_pages_v_version_related_mode";
  DROP TYPE "public"."enum__insurance_pages_v_version_related_card_layout";
  DROP TYPE "public"."enum__insurance_pages_v_version_status";
  DROP TYPE "public"."enum_carrier_pages_blocks_button_button_url_type";
  DROP TYPE "public"."enum_carrier_pages_blocks_button_variant";
  DROP TYPE "public"."enum_carrier_pages_blocks_button_button_width";
  DROP TYPE "public"."enum_carrier_pages_breadcrumbs_items_link_type";
  DROP TYPE "public"."enum_carrier_pages_b_logos_vertical";
  DROP TYPE "public"."enum_carrier_pages_b_page_sec_bg_color";
  DROP TYPE "public"."enum_carrier_pages_b_page_sec_padding";
  DROP TYPE "public"."enum_carrier_pages_b_detailed_card_carrier_config_vertical";
  DROP TYPE "public"."enum_carrier_pages_b_small_card_carrier_name_vertical";
  DROP TYPE "public"."enum_carrier_pages_b_small_card_button_u_r_l_type";
  DROP TYPE "public"."enum_carrier_pages_b_comparison_card_comparsion_items_vertical";
  DROP TYPE "public"."enum_carrier_pages_b_map_card_carrier_config_vertical";
  DROP TYPE "public"."enum_carrier_pages_b_reviews_card_carrier_config_vertical";
  DROP TYPE "public"."enum_carrier_pages_b_short_card_carrier_config_vertical";
  DROP TYPE "public"."enum_carrier_pages_content_sections_bg_color";
  DROP TYPE "public"."enum_carrier_pages_content_sections_padding";
  DROP TYPE "public"."enum_carrier_pages_hero_section_hero_type";
  DROP TYPE "public"."enum_carrier_pages_hero_section_hero_style";
  DROP TYPE "public"."enum_carrier_pages_hero_section_cta_type";
  DROP TYPE "public"."enum_carrier_pages_breadcrumbs_position";
  DROP TYPE "public"."enum_carrier_pages_product_type";
  DROP TYPE "public"."enum_carrier_pages_layout";
  DROP TYPE "public"."enum_carrier_pages_page_type";
  DROP TYPE "public"."enum_carrier_pages_related_mode";
  DROP TYPE "public"."enum_carrier_pages_related_card_layout";
  DROP TYPE "public"."enum_carrier_pages_status";
  DROP TYPE "public"."enum__carrier_pages_v_blocks_button_button_url_type";
  DROP TYPE "public"."enum__carrier_pages_v_blocks_button_variant";
  DROP TYPE "public"."enum__carrier_pages_v_blocks_button_button_width";
  DROP TYPE "public"."enum__carrier_pages_v_version_breadcrumbs_items_link_type";
  DROP TYPE "public"."enum___carrier_pages_v_b_logos_v_vertical";
  DROP TYPE "public"."enum___carrier_pages_v_b_page_sec_v_bg_color";
  DROP TYPE "public"."enum___carrier_pages_v_b_page_sec_v_padding";
  DROP TYPE "public"."enum___carrier_pages_v_b_detailed_card_v_carrier_config__6u8v76";
  DROP TYPE "public"."enum___carrier_pages_v_b_small_card_v_carrier_name_vertical";
  DROP TYPE "public"."enum___carrier_pages_v_b_small_card_v_button_u_r_l_type";
  DROP TYPE "public"."enum___carrier_pages_v_b_comparison_card_v_comparsion_it_iyqzpa";
  DROP TYPE "public"."enum___carrier_pages_v_b_map_card_v_carrier_config_vertical";
  DROP TYPE "public"."enum___carrier_pages_v_b_reviews_card_v_carrier_config_vertical";
  DROP TYPE "public"."enum___carrier_pages_v_b_short_card_v_carrier_config_vertical";
  DROP TYPE "public"."enum__carrier_pages_v_version_content_sections_bg_color";
  DROP TYPE "public"."enum__carrier_pages_v_version_content_sections_padding";
  DROP TYPE "public"."enum__carrier_pages_v_version_hero_section_hero_type";
  DROP TYPE "public"."enum__carrier_pages_v_version_hero_section_hero_style";
  DROP TYPE "public"."enum__carrier_pages_v_version_hero_section_cta_type";
  DROP TYPE "public"."enum__carrier_pages_v_version_breadcrumbs_position";
  DROP TYPE "public"."enum__carrier_pages_v_version_product_type";
  DROP TYPE "public"."enum__carrier_pages_v_version_layout";
  DROP TYPE "public"."enum__carrier_pages_v_version_page_type";
  DROP TYPE "public"."enum__carrier_pages_v_version_related_mode";
  DROP TYPE "public"."enum__carrier_pages_v_version_related_card_layout";
  DROP TYPE "public"."enum__carrier_pages_v_version_status";
  DROP TYPE "public"."enum_legal_pages_status";
  DROP TYPE "public"."enum__legal_pages_v_version_status";
  DROP TYPE "public"."enum_authors_linked_in_u_r_l_type";
  DROP TYPE "public"."enum_authors_twitter_u_r_l_type";
  DROP TYPE "public"."enum_authors_related_article_layout";
  DROP TYPE "public"."enum_authors_status";
  DROP TYPE "public"."enum__authors_v_version_linked_in_u_r_l_type";
  DROP TYPE "public"."enum__authors_v_version_twitter_u_r_l_type";
  DROP TYPE "public"."enum__authors_v_version_related_article_layout";
  DROP TYPE "public"."enum__authors_v_version_status";
  DROP TYPE "public"."enum_users_role";
  DROP TYPE "public"."enum_nav_mega_cols_links_link_type";
  DROP TYPE "public"."enum_nav_mega_promo_cta_link_type";
  DROP TYPE "public"."enum_nav_menu_link_type";
  DROP TYPE "public"."enum_nav_footer_cols_links_link_type";
  DROP TYPE "public"."enum_nav_footer_legal_link_type";
  DROP TYPE "public"."enum_site_navigation_status";
  DROP TYPE "public"."enum__nav_mega_cols_links_v_link_type";
  DROP TYPE "public"."enum__nav_mega_promo_v_cta_link_type";
  DROP TYPE "public"."enum__nav_menu_v_link_type";
  DROP TYPE "public"."enum__nav_footer_cols_links_v_link_type";
  DROP TYPE "public"."enum__nav_footer_legal_v_link_type";
  DROP TYPE "public"."enum__site_navigation_v_version_status";
  DROP TYPE "public"."enum_site_schema_status";
  DROP TYPE "public"."enum__site_schema_v_version_status";`)
}
