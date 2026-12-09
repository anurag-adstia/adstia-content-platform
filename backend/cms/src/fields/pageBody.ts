import {
  BLOCK_CONTEXTS,
  PAGE_BODY_BLOCK_SLUGS,
  PAGE_SCHEMA_TYPES,
  PAGE_STYLES,
  STRUCTURED_DATA,
} from '@adstia/blocks';
import type { Field, SelectField } from 'payload';

import { showWhen } from '../lib/showWhen';

/**
 * A page's body: its sections, in order (dynamic-pages.md Phase 2). A page with a body shows
 * it in place of its template's own fields; pages without one keep their template until they
 * are moved (Phase 3).
 */

const STYLE_LABELS: Record<(typeof PAGE_STYLES)[number], string> = {
  home: 'Home',
  about: 'About',
  hub: 'Article hub',
  archive: 'Archive',
  article: 'Article',
  legal: 'Legal',
};
const CONTEXT_LABELS: Record<(typeof BLOCK_CONTEXTS)[number], string> = {
  none: 'Nothing',
  product: 'Product and state',
  carrier: 'Product, as a carrier page',
};

export const bodyField: Field = {
  name: 'body',
  label: 'Page sections',
  type: 'blocks',
  blocks: [],
  blockReferences: [...PAGE_BODY_BLOCK_SLUGS],
  labels: { singular: 'Section', plural: 'Sections' },
  admin: {
    description:
      'The page, section by section: hero, article body, lists... With no sections, the page shows its template.',
  },
};

const STRUCTURED_DATA_LABELS: Record<(typeof STRUCTURED_DATA)[number], string> = {
  article: 'Article (with research data)',
  webPage: 'Web page',
  aboutPage: 'About page',
  collectionPage: 'Collection page',
  none: 'None',
};

/** One page setting; on a page, an empty one takes its page type's default. */
const setting = (field: SelectField, onPage: boolean): SelectField => ({
  ...field,
  admin: {
    ...field.admin,
    width: '25%',
    description: `${String(field.admin?.description)}${onPage ? ' Default: from the page type.' : ''}`,
  },
});

/** The page settings, for a page (`onPage`) or as a page type's defaults. */
export const pageSettingFields = (onPage: boolean): SelectField[] =>
  (
    [
      {
        name: 'pageStyle',
        label: 'Page style',
        type: 'select',
        options: PAGE_STYLES.map((value) => ({ label: STYLE_LABELS[value], value })),
        admin: { description: 'The wrapper around the sections.' },
      },
      {
        name: 'schemaType',
        label: 'Schema type',
        type: 'select',
        options: PAGE_SCHEMA_TYPES.map((value) => ({ label: value, value })),
        admin: { description: 'Microdata type of the wrapper.' },
      },
      {
        name: 'blockContext',
        label: 'Blocks get',
        type: 'select',
        options: BLOCK_CONTEXTS.map((value) => ({ label: CONTEXT_LABELS[value], value })),
        admin: { description: 'What carrier cards and forms read from the page.' },
      },
      {
        name: 'structuredData',
        label: 'Structured data',
        type: 'select',
        options: STRUCTURED_DATA.map((value) => ({ label: STRUCTURED_DATA_LABELS[value], value })),
        admin: { description: 'The JSON-LD search engines get.' },
      },
    ] satisfies SelectField[]
  ).map((field) => setting(field, onPage));

export const bodySettingsField: Field = {
  type: 'collapsible',
  label: 'Page sections: settings',
  admin: {
    initCollapsed: true,
    condition: showWhen({ field: 'body', truthy: true }),
  },
  fields: [{ type: 'row', fields: pageSettingFields(true) }],
};
