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
import { LINKABLE_COLLECTIONS, linkAddressProblem, storedHref } from './link';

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
          // The address: Payload's own hook encodes any address its patterns miss
          // ("/quote?src=fb.ads" became "%2Fquote…") and its check refuses spaces, while it lets
          // javascript: through. Ours tidies it and refuses only what would run script.
          ...defaultFields.map((field) =>
            'name' in field && field.name === 'url' && field.type === 'text'
              ? {
                  ...field,
                  hooks: {
                    beforeChange: [({ value }: { value?: unknown }) => storedHref(value)],
                  },
                  validate: (
                    value: unknown,
                    { siblingData }: { siblingData: Record<string, unknown> },
                  ) =>
                    siblingData?.linkType === 'internal'
                      ? true
                      : !(typeof value === 'string' && value.trim())
                        ? 'Add an address.'
                        : (linkAddressProblem(value) ?? true),
                }
              : field,
          ),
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

type Data = Record<string, unknown>;

/**
 * The text with every custom link's address as it is stored (storedHref: tidied, "#" for one
 * that would run script). Payload runs a link's own field hooks only for nodes with an id, and
 * the studio's links have none: this runs on the whole text, on every save, drafts too.
 */
export function withSafeLinks(value: unknown): unknown {
  let changed = false;
  const walk = (node: unknown): unknown => {
    if (!node || typeof node !== 'object' || Array.isArray(node)) return node;
    const data = node as Data;
    let next = data;
    const fields = data.fields as Data | undefined;
    if (
      (data.type === 'link' || data.type === 'autolink') &&
      fields &&
      fields.linkType !== 'internal' &&
      typeof fields.url === 'string'
    ) {
      const url = storedHref(fields.url);
      if (url !== fields.url) {
        changed = true;
        next = { ...data, fields: { ...fields, url } };
      }
    }
    if (Array.isArray(data.children)) {
      const children = data.children.map(walk);
      if (children.some((child, index) => child !== (data.children as unknown[])[index])) {
        next = { ...next, children };
      }
    }
    return next;
  };
  const root = (value as { root?: unknown } | null)?.root;
  if (!root) return value;
  const walked = walk(root);
  return changed ? { ...(value as Data), root: walked } : value;
}

export const richText = ({ blocks, tableOnly, ...field }: RichTextArgs): RichTextField => ({
  ...field,
  type: 'richText',
  hooks: {
    ...field.hooks,
    beforeChange: [...(field.hooks?.beforeChange ?? []), ({ value }) => withSafeLinks(value)],
  },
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
