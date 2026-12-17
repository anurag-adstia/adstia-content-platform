import type { Payload } from 'payload';
import { beforeAll, describe, expect, it } from 'vitest';

import { makeSite, testPayload } from '../../test/helpers';

import { plainRichText, richTextTableData, tableDataRichText } from './tableContent';

let payload: Payload;
let site: number;

beforeAll(async () => {
  payload = await testPayload();
  site = (await makeSite(payload, 'table-site')).id;
});

/** Author expertise holding one Table block with `table` as its grid. */
const expertise = (table: unknown) => ({
  root: {
    type: 'root',
    format: '',
    indent: 0,
    version: 1,
    direction: null,
    children: [
      {
        type: 'block',
        version: 2,
        format: '',
        fields: {
          id: 'tb1',
          blockName: '',
          blockType: 'simpleTable',
          title: 'Minimums',
          table,
          footnote: plainRichText('Source: [CMS](https://cms.gov)'),
        },
      },
    ],
  },
});

const grid = tableDataRichText({
  thead: [{ value: 'Coverage' }],
  tbody: [{ body: [{ value: 'See [rules](/texas)' }] }],
})!;

describe('Table block grid (table-only rich text)', () => {
  it('saves a table, links and footnote kept', async () => {
    const author = await payload.create({
      collection: 'authors',
      data: { site, name: 'Table Ok', expertise: expertise(grid) } as never,
      overrideAccess: true,
    });
    const fields = (
      author.expertise as unknown as { root: { children: { fields: Record<string, unknown> }[] } }
    ).root.children[0]!.fields;
    expect(richTextTableData(fields.table)).toEqual({
      thead: [{ value: 'Coverage' }],
      tbody: [{ body: [{ value: 'See [rules](/texas)' }] }],
    });
  });

  it('refuses text beside the table', async () => {
    const stray = {
      root: {
        ...(grid.root as object),
        children: [
          ...((grid.root as { children: unknown[] }).children ?? []),
          {
            type: 'paragraph',
            version: 1,
            format: '',
            indent: 0,
            direction: null,
            textFormat: 0,
            textStyle: '',
            children: [
              {
                type: 'text',
                text: 'stray',
                version: 1,
                format: 0,
                detail: 0,
                mode: 'normal',
                style: '',
              },
            ],
          },
        ],
      },
    };
    await expect(
      payload.create({
        collection: 'authors',
        data: { site, name: 'Table Bad', expertise: expertise(stray) } as never,
        overrideAccess: true,
      }),
    ).rejects.toMatchObject({
      data: {
        errors: expect.arrayContaining([
          expect.objectContaining({ message: expect.stringContaining('Only the table goes here') }),
        ]),
      },
    });
  });
});
