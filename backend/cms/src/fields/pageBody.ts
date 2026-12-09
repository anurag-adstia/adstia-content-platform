import {
  BLOCK_CONTEXTS,
  PAGE_BODY_BLOCK_SLUGS,
  PAGE_SCHEMA_TYPES,
  PAGE_STYLES,
} from '@adstia/blocks';
import type { Field } from 'payload';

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
      'The page, section by section: hero, article body, lists... When it has sections, the page shows them instead of the fields below.',
  },
};

export const bodySettingsField: Field = {
  type: 'collapsible',
  label: 'Page sections: settings',
  admin: {
    initCollapsed: true,
    condition: showWhen({ field: 'body', truthy: true }),
  },
  fields: [
    {
      type: 'row',
      fields: [
        {
          name: 'pageStyle',
          label: 'Page style',
          type: 'select',
          options: PAGE_STYLES.map((value) => ({ label: STYLE_LABELS[value], value })),
          admin: {
            width: '33%',
            description: "The wrapper around the sections. Default: as the page's template.",
          },
        },
        {
          name: 'schemaType',
          label: 'Schema type',
          type: 'select',
          options: PAGE_SCHEMA_TYPES.map((value) => ({ label: value, value })),
          admin: {
            width: '33%',
            description: "For search engines. Default: as the page's template.",
          },
        },
        {
          name: 'blockContext',
          label: 'Blocks get',
          type: 'select',
          options: BLOCK_CONTEXTS.map((value) => ({ label: CONTEXT_LABELS[value], value })),
          admin: {
            width: '33%',
            description:
              "What carrier cards and forms read from the page. Default: as the page's template.",
          },
        },
      ],
    },
  ],
};
