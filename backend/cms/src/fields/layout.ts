import { LIST_ALIGNS, LIST_COLUMNS, LIST_GAPS } from '@adstia/blocks';
import type { Field, SelectField } from 'payload';

/**
 * The Layout section of list blocks (studio-admin.md §25): Columns, Gap and Align, the same on
 * every block that shows a list of cards. A collapsible, so the fields keep their place in the
 * data: `cardGrid` stays where it was (no data to move), `gap` and `itemsAlign` are new. Empty
 * means "as the block always looked".
 */

const COLUMN_LABELS: Record<(typeof LIST_COLUMNS)[number], string> = {
  auto: 'Auto',
  '1': '1',
  '2': '2',
  '3': '3',
  '4': '4',
};
const GAP_LABELS: Record<(typeof LIST_GAPS)[number], string> = {
  small: 'Small',
  medium: 'Medium',
  large: 'Large',
};
const ALIGN_LABELS: Record<(typeof LIST_ALIGNS)[number], string> = {
  left: 'Left',
  center: 'Centre',
  right: 'Right',
};

export const listColumnOptions = LIST_COLUMNS.map((value) => ({
  label: COLUMN_LABELS[value],
  value,
}));

type EnumName = SelectField['enumName'];

const BUTTONS = { studio: { appearance: 'buttons' } };

export function listLayout({
  columnsDescription,
  enumNames = {},
}: {
  /** What empty Columns shows on this block. */
  columnsDescription: string;
  /** Kept as each block already had them, so no enum is renamed. */
  enumNames?: { columns?: EnumName; gap?: EnumName; align?: EnumName };
}): Field {
  return {
    type: 'collapsible',
    label: 'Layout',
    // In the studio: part of the block's "Layout & style" section, as buttons (§27).
    custom: { studio: { section: 'layoutStyle' } },
    fields: [
      {
        type: 'row',
        fields: [
          {
            name: 'cardGrid',
            custom: BUTTONS,
            label: 'Columns',
            type: 'select',
            ...(enumNames.columns && { enumName: enumNames.columns }),
            options: listColumnOptions,
            admin: {
              width: '34%',
              description: `Auto fits as many as there is room for; a number is the most per row on wide screens. Phones show one per row. ${columnsDescription}`,
            },
          },
          {
            name: 'gap',
            custom: BUTTONS,
            label: 'Gap',
            type: 'select',
            ...(enumNames.gap && { enumName: enumNames.gap }),
            options: LIST_GAPS.map((value) => ({ label: GAP_LABELS[value], value })),
            admin: { width: '33%', description: 'Space between items. Default: medium.' },
          },
          {
            name: 'itemsAlign',
            custom: BUTTONS,
            label: 'Align',
            type: 'select',
            ...(enumNames.align && { enumName: enumNames.align }),
            options: LIST_ALIGNS.map((value) => ({ label: ALIGN_LABELS[value], value })),
            admin: {
              width: '33%',
              description: 'Where a row that is not full sits. Default: left.',
            },
          },
        ],
      },
    ],
  };
}
