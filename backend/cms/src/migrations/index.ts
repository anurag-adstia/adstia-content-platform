import * as migration_20261206_061705_initial from './20261206_061705_initial';
import * as migration_20261206_063652_content_core from './20261206_063652_content_core';
import * as migration_20261206_065306_site_settings_ahrefs from './20261206_065306_site_settings_ahrefs';
import * as migration_20261206_070800_scheduled_publish from './20261206_070800_scheduled_publish';
import * as migration_20261206_075817_seo_settings from './20261206_075817_seo_settings';
import * as migration_20261206_141417_studio_favorites from './20261206_141417_studio_favorites';
import * as migration_20261206_142517_activity_log from './20261206_142517_activity_log';
import * as migration_20261207_175004_content_size from './20261207_175004_content_size';
import * as migration_20261207_191220_robots_txt from './20261207_191220_robots_txt';
import * as migration_20261207_193426_site_head_code from './20261207_193426_site_head_code';
import * as migration_20261208_200031_carrier_cards_layout from './20261208_200031_carrier_cards_layout';
import * as migration_20261208_201134_carrier_cards_auto_columns from './20261208_201134_carrier_cards_auto_columns';
import * as migration_20261208_203421_page_templates from './20261208_203421_page_templates';
import * as migration_20261208_221438_saved_sections from './20261208_221438_saved_sections';
import * as migration_20261209_154447_list_layout from './20261209_154447_list_layout';
import * as migration_20261209_154505_ai_guides from './20261209_154505_ai_guides';
import * as migration_20261209_155514_block_style from './20261209_155514_block_style';
import * as migration_20261209_155710_ai_guide_examples from './20261209_155710_ai_guide_examples';
import * as migration_20261209_160701_ai_guide_template from './20261209_160701_ai_guide_template';
import * as migration_20261209_161632_ai_documents from './20261209_161632_ai_documents';
import * as migration_20261209_161851_page_section_layout from './20261209_161851_page_section_layout';
import * as migration_20261209_174215_page_body from './20261209_174215_page_body';
import * as migration_20261209_185702_page_types from './20261209_185702_page_types';
import * as migration_20261214_174848_table_rich_cells from './20261214_174848_table_rich_cells';
import * as migration_20261215_090000_texts_parent_index from './20261215_090000_texts_parent_index';
import * as migration_20261215_193011_content_in_body from './20261215_193011_content_in_body';
import * as migration_20261221_185452_page_schema_and_code from './20261221_185452_page_schema_and_code';
import * as migration_20261221_212404_archive_only_under from './20261221_212404_archive_only_under';
import * as migration_20261221_215807_author_works_for from './20261221_215807_author_works_for';

export const migrations = [
  {
    up: migration_20261206_061705_initial.up,
    down: migration_20261206_061705_initial.down,
    name: '20261206_061705_initial',
  },
  {
    up: migration_20261206_063652_content_core.up,
    down: migration_20261206_063652_content_core.down,
    name: '20261206_063652_content_core',
  },
  {
    up: migration_20261206_065306_site_settings_ahrefs.up,
    down: migration_20261206_065306_site_settings_ahrefs.down,
    name: '20261206_065306_site_settings_ahrefs',
  },
  {
    up: migration_20261206_070800_scheduled_publish.up,
    down: migration_20261206_070800_scheduled_publish.down,
    name: '20261206_070800_scheduled_publish',
  },
  {
    up: migration_20261206_075817_seo_settings.up,
    down: migration_20261206_075817_seo_settings.down,
    name: '20261206_075817_seo_settings',
  },
  {
    up: migration_20261206_141417_studio_favorites.up,
    down: migration_20261206_141417_studio_favorites.down,
    name: '20261206_141417_studio_favorites',
  },
  {
    up: migration_20261206_142517_activity_log.up,
    down: migration_20261206_142517_activity_log.down,
    name: '20261206_142517_activity_log',
  },
  {
    up: migration_20261207_175004_content_size.up,
    down: migration_20261207_175004_content_size.down,
    name: '20261207_175004_content_size',
  },
  {
    up: migration_20261207_191220_robots_txt.up,
    down: migration_20261207_191220_robots_txt.down,
    name: '20261207_191220_robots_txt',
  },
  {
    up: migration_20261207_193426_site_head_code.up,
    down: migration_20261207_193426_site_head_code.down,
    name: '20261207_193426_site_head_code',
  },
  {
    up: migration_20261208_200031_carrier_cards_layout.up,
    down: migration_20261208_200031_carrier_cards_layout.down,
    name: '20261208_200031_carrier_cards_layout',
  },
  {
    up: migration_20261208_201134_carrier_cards_auto_columns.up,
    down: migration_20261208_201134_carrier_cards_auto_columns.down,
    name: '20261208_201134_carrier_cards_auto_columns',
  },
  {
    up: migration_20261208_203421_page_templates.up,
    down: migration_20261208_203421_page_templates.down,
    name: '20261208_203421_page_templates',
  },
  {
    up: migration_20261208_221438_saved_sections.up,
    down: migration_20261208_221438_saved_sections.down,
    name: '20261208_221438_saved_sections',
  },
  {
    up: migration_20261209_154447_list_layout.up,
    down: migration_20261209_154447_list_layout.down,
    name: '20261209_154447_list_layout',
  },
  {
    up: migration_20261209_154505_ai_guides.up,
    down: migration_20261209_154505_ai_guides.down,
    name: '20261209_154505_ai_guides',
  },
  {
    up: migration_20261209_155514_block_style.up,
    down: migration_20261209_155514_block_style.down,
    name: '20261209_155514_block_style',
  },
  {
    up: migration_20261209_155710_ai_guide_examples.up,
    down: migration_20261209_155710_ai_guide_examples.down,
    name: '20261209_155710_ai_guide_examples',
  },
  {
    up: migration_20261209_160701_ai_guide_template.up,
    down: migration_20261209_160701_ai_guide_template.down,
    name: '20261209_160701_ai_guide_template',
  },
  {
    up: migration_20261209_161632_ai_documents.up,
    down: migration_20261209_161632_ai_documents.down,
    name: '20261209_161632_ai_documents',
  },
  {
    up: migration_20261209_161851_page_section_layout.up,
    down: migration_20261209_161851_page_section_layout.down,
    name: '20261209_161851_page_section_layout',
  },
  {
    up: migration_20261209_174215_page_body.up,
    down: migration_20261209_174215_page_body.down,
    name: '20261209_174215_page_body',
  },
  {
    up: migration_20261209_185702_page_types.up,
    down: migration_20261209_185702_page_types.down,
    name: '20261209_185702_page_types',
  },
  {
    up: migration_20261214_174848_table_rich_cells.up,
    down: migration_20261214_174848_table_rich_cells.down,
    name: '20261214_174848_table_rich_cells',
  },
  {
    up: migration_20261215_090000_texts_parent_index.up,
    down: migration_20261215_090000_texts_parent_index.down,
    name: '20261215_090000_texts_parent_index',
  },
  {
    up: migration_20261215_193011_content_in_body.up,
    down: migration_20261215_193011_content_in_body.down,
    name: '20261215_193011_content_in_body',
  },
  {
    up: migration_20261221_185452_page_schema_and_code.up,
    down: migration_20261221_185452_page_schema_and_code.down,
    name: '20261221_185452_page_schema_and_code',
  },
  {
    up: migration_20261221_212404_archive_only_under.up,
    down: migration_20261221_212404_archive_only_under.down,
    name: '20261221_212404_archive_only_under',
  },
  {
    up: migration_20261221_215807_author_works_for.up,
    down: migration_20261221_215807_author_works_for.down,
    name: '20261221_215807_author_works_for'
  },
];
