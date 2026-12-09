import { BLOCK_HIDE_ON, BLOCK_SPACES } from '@adstia/blocks';
import type { Block, Field } from 'payload';

import { fittedEnumName } from '../blocks/dbName';

/**
 * The Style section of every block (studio-admin.md §26): space above and below, hide on phones
 * or on larger screens, and an anchor id. A named group (`style`), so the names cannot clash
 * with a block's own fields. Empty means "as the block always looked".
 */

const SPACE_LABELS: Record<(typeof BLOCK_SPACES)[number], string> = {
  none: 'No space',
  small: 'Small',
  medium: 'Medium',
  large: 'Large',
};
const HIDE_LABELS: Record<(typeof BLOCK_HIDE_ON)[number], string> = {
  phone: 'Phones',
  desktop: 'Tablets and desktops',
};

const BUTTONS = { studio: { appearance: 'buttons' } };

const spaceOptions = BLOCK_SPACES.map((value) => ({ label: SPACE_LABELS[value], value }));

export function blockStyle({ anchor }: { anchor: boolean }): Field {
  return {
    name: 'style',
    label: 'Style',
    type: 'group',
    admin: { description: 'Default: as the block always looks.' },
    // In the studio: part of the block's "Layout & style" section, as buttons (§27).
    custom: { studio: { section: 'layoutStyle' } },
    fields: [
      {
        type: 'row',
        fields: [
          {
            name: 'spaceAbove',
            custom: BUTTONS,
            label: 'Space above',
            type: 'select',
            enumName: fittedEnumName('space_above'),
            options: spaceOptions,
            admin: { width: '50%' },
          },
          {
            name: 'spaceBelow',
            custom: BUTTONS,
            label: 'Space below',
            type: 'select',
            enumName: fittedEnumName('space_below'),
            options: spaceOptions,
            admin: { width: '50%' },
          },
        ],
      },
      {
        type: 'row',
        fields: [
          {
            name: 'hideOn',
            custom: { studio: { appearance: 'buttons', emptyLabel: 'Never' } },
            label: 'Hide on',
            type: 'select',
            enumName: fittedEnumName('hide_on'),
            options: BLOCK_HIDE_ON.map((value) => ({ label: HIDE_LABELS[value], value })),
            admin: {
              width: '50%',
              description: 'Phones are screens narrower than 768px.',
            },
          },
          ...(anchor
            ? [
                {
                  name: 'anchor',
                  label: 'Anchor id',
                  type: 'text',
                  admin: {
                    width: '50%',
                    description: 'Lets links jump to this block, e.g. "compare-plans".',
                  },
                } satisfies Field,
              ]
            : []),
        ],
      },
    ],
  };
}

/** Adds the Style section to a block. Blocks with their own anchor field keep that one. */
export const withStyle = (block: Block): Block => {
  const ownAnchor = block.fields.some((field) =>
    'fields' in field && field.type === 'row'
      ? field.fields.some((inner) => 'name' in inner && inner.name === 'anchor')
      : 'name' in field && field.name === 'anchor',
  );
  return { ...block, fields: [...block.fields, blockStyle({ anchor: !ownAnchor })] };
};
