import type { ReactNode } from 'react';

import InlineText from './InlineText';

export type SimpleTableData = {
  head: { key: string; value?: string | null }[];
  rows: { key: string; cells: { key: string; value?: string | null }[] }[];
};

/** Simple table. Neutral props, shared by Storyblok and the CMS. */
export default function SimpleTableView({
  title,
  description,
  table,
  footnote,
  editable = {},
}: {
  title?: string | null;
  /** Rendered rich text; undefined when there is none. */
  description?: ReactNode;
  table?: SimpleTableData | null;
  footnote?: string | null;
  editable?: Record<string, string>;
}) {
  return (
    <div {...editable} className={`simpleTable ContentSection--default`}>
      {title && <h4 className="headingXS mb-4">{title}</h4>}
      {description !== undefined && description}
      {table && (
        <div className="tableWrapper">
          <div className="border-primary-400 max-h-112.25 overflow-auto rounded-2xl border">
            <table className="min-w-full border-collapse text-left">
              <thead className="sticky top-0 z-10 shadow-md">
                <tr className="">
                  {table.head.map((th) => (
                    <th
                      key={th.key}
                      className="border-primary-200 bg-primary-50 paragraphSM-bold text-primary-400 border-r border-b px-[16px] py-[12px] last:border-r-0"
                    >
                      <InlineText value={th.value} />
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {table.rows.map((tr) => (
                  <tr
                    key={tr.key}
                    className="odd:bg-neutrals-50 even:bg-neutrals-200 border-b border-neutral-100 last:border-0"
                  >
                    {tr.cells.map((td) => (
                      <td
                        key={td.key}
                        className="p text-neutrals-600 paragraphSM border-r border-b border-neutral-200 px-[16px] py-[6px]"
                      >
                        <InlineText value={td.value} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {footnote && (
            <p className="disclaimerFootNote mt-2">
              <InlineText value={footnote} />
            </p>
          )}
        </div>
      )}
    </div>
  );
}
