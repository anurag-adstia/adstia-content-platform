import { LIST_ALIGNS, LIST_COLUMNS, LIST_GAPS } from '@adstia/blocks';
import type { Field, SelectField } from 'payload';

/**
 * The Layout section of list blocks (studio-admin.md §25): Columns, Gap and Align, the same on
 * every block that shows a list of cards. A collapsible, so the fields keep their place in the
 * data: `cardGrid` stays where it was (no data to move), `gap` and `itemsAlign` are new. Empty
 * means "as the block always looked".
 */

const COLUMN_LABELS: Record<(typeof LIST_COLUMNS)[number], string> = {
  auto: 'Auto (fit to space)',
  '1': '1 column',
  '2': '2 columns',
  '3': '3 columns',
  '4': '4 columns',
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
    fields: [
      {
        type: 'row',
        fields: [
          {
            name: 'cardGrid',
            label: 'Columns',
            type: 'select',
            ...(enumNames.columns && { enumName: enumNames.columns }),
            options: listColumnOptions,
            admin: {
              width: '34%',
              description: `Auto fits as many as the space allows; a number is the most per row on wide screens. Phones show one per row. ${columnsDescription}`,
            },
          },
          {
            name: 'gap',
            label: 'Gap',
            type: 'select',
            ...(enumNames.gap && { enumName: enumNames.gap }),
            options: LIST_GAPS.map((value) => ({ label: GAP_LABELS[value], value })),
            admin: { width: '33%', description: 'Space between items. Empty: medium.' },
          },
          {
            name: 'itemsAlign',
            label: 'Align',
            type: 'select',
            ...(enumNames.align && { enumName: enumNames.align }),
            options: LIST_ALIGNS.map((value) => ({ label: ALIGN_LABELS[value], value })),
            admin: {
              width: '33%',
              description: 'Where a row that is not full sits. Empty: left.',
            },
          },
        ],
      },
    ],
  };
}
