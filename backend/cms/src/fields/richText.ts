import {
  BlocksFeature,
  EXPERIMENTAL_TableFeature,
  FixedToolbarFeature,
  LinkFeature,
  lexicalEditor,
} from '@payloadcms/richtext-lexical';
import type { BlockSlug, RichTextField } from 'payload';
import { richText as richTextValidation } from 'payload/shared';

import {
  FULL_RICH_TEXT_BLOCK_SLUGS,
  LEAF_RICH_TEXT_BLOCK_SLUGS,
  MID_RICH_TEXT_BLOCK_SLUGS,
} from '@adstia/blocks';
import { tableOnlyProblem } from '../blocks/tableContent';
import { LINKABLE_COLLECTIONS } from './link';

const editor = (blocks?: readonly BlockSlug[]) =>
  lexicalEditor({
    features: ({ defaultFeatures }) => [
      // Only nodes the studio's editor knows (lib/richtext/nodes.tsx), so text written in the
      // Payload admin still opens there: no relationship nodes, and no autolink nodes (a typed
      // URL stays text; links are made with the link button).
      ...defaultFeatures.filter(
        (feature) => feature.key !== 'link' && feature.key !== 'relationship',
      ),
      LinkFeature({
        disableAutoLinks: true,
        enabledCollections: LINKABLE_COLLECTIONS,
        // A section of the linked page (studio-admin.md §22): the website appends "#anchor".
        fields: ({ defaultFields }) => [
          ...defaultFields,
          {
            name: 'anchor',
            label: 'Section (anchor)',
            type: 'text',
            admin: {
              condition: (_data, siblingData) => siblingData?.linkType === 'internal',
            },
          },
        ],
      }),
      // Tables in text (studio-admin.md §23): Lexical's table nodes, which the studio edits.
      EXPERIMENTAL_TableFeature(),
      ...(blocks ? [BlocksFeature({ blocks: [...blocks] })] : []),
      FixedToolbarFeature(),
    ],
  });

/** Lexical defaults, internal links to page collections, fixed toolbar. No embedded blocks. */
export const defaultEditor = editor();

/** Rich-text editors that can embed blocks. See the tiers explained in blocks/slugs.ts. */
const blockEditors = {
  full: editor(FULL_RICH_TEXT_BLOCK_SLUGS),
  mid: editor(MID_RICH_TEXT_BLOCK_SLUGS),
  leaf: editor(LEAF_RICH_TEXT_BLOCK_SLUGS),
};

const blockSlugs = {
  full: FULL_RICH_TEXT_BLOCK_SLUGS,
  mid: MID_RICH_TEXT_BLOCK_SLUGS,
  leaf: LEAF_RICH_TEXT_BLOCK_SLUGS,
};

type RichTextArgs = Omit<RichTextField, 'type' | 'editor'> & {
  /** Which blocks can be embedded. Omit for plain rich text. */
  blocks?: keyof typeof blockEditors;
  /**
   * Exactly one table and nothing else (the Table block's grid): the studio keeps it that way
   * and saving refuses anything else.
   */
  tableOnly?: boolean;
};

export const richText = ({ blocks, tableOnly, ...field }: RichTextArgs): RichTextField => ({
  ...field,
  type: 'richText',
  editor: blocks ? blockEditors[blocks] : defaultEditor,
  ...(tableOnly
    ? {
        validate: (value, options) => tableOnlyProblem(value) ?? richTextValidation(value, options),
      }
    : {}),
  // The studio reads which blocks the text can embed from here (Lexical keeps it in its
  // feature config, which is not meant to be read from outside).
  custom: {
    ...field.custom,
    studio: {
      ...field.custom?.studio,
      blocks: blocks ? [...blockSlugs[blocks]] : [],
      ...(tableOnly ? { tableOnly: true } : {}),
    },
  },
});
