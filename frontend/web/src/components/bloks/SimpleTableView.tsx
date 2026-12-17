import type { ReactNode } from 'react';

import type { TableCell } from '@/components/rich-text/RichText';
import { LINKS_CLASS } from '@/lib/content/linkStyle';

export type SimpleTableData = {
  /** Header cells; null when the table has no header row. */
  head: TableCell[] | null;
  rows: TableCell[][];
};

/** A cell's attributes: span and (when not left) alignment. */
const cellProps = (cell: TableCell) => ({
  ...(cell.colSpan ? { colSpan: cell.colSpan } : {}),
  ...(cell.rowSpan ? { rowSpan: cell.rowSpan } : {}),
  ...(cell.align ? { style: { textAlign: cell.align } } : {}),
});

/** Simple table: a bordered box that scrolls, a sticky header row and striped rows. */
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
  /** Rendered footnote; undefined when there is none. */
  footnote?: ReactNode;
  editable?: Record<string, string>;
}) {
  return (
    <div {...editable} className={`simpleTable ContentSection--default`}>
      {title && <h4 className="headingXS mb-4">{title}</h4>}
      {description !== undefined && description}
      {table && (
        <div className={`tableWrapper ${LINKS_CLASS}`}>
          <div className="border-primary-400 max-h-112.25 overflow-auto rounded-2xl border">
            <table className="min-w-full border-collapse text-left">
              {table.head && (
                <thead className="sticky top-0 z-10 shadow-md">
                  <tr className="">
                    {table.head.map((cell, index) => (
                      <th
                        key={index}
                        {...cellProps(cell)}
                        className="border-primary-200 bg-primary-50 paragraphSM-bold text-primary-400 border-r border-b px-[16px] py-[12px] last:border-r-0"
                      >
                        {cell.content}
                      </th>
                    ))}
                  </tr>
                </thead>
              )}
              <tbody>
                {table.rows.map((row, index) => (
                  <tr
                    key={index}
                    className="odd:bg-neutrals-50 even:bg-neutrals-200 border-b border-neutral-100 last:border-0"
                  >
                    {row.map((cell, column) =>
                      cell.header ? (
                        <th
                          key={column}
                          scope="row"
                          {...cellProps(cell)}
                          className="bg-primary-50 paragraphSM-bold text-primary-400 border-r border-b border-neutral-200 px-[16px] py-[6px]"
                        >
                          {cell.content}
                        </th>
                      ) : (
                        <td
                          key={column}
                          {...cellProps(cell)}
                          className="p text-neutrals-600 paragraphSM border-r border-b border-neutral-200 px-[16px] py-[6px]"
                        >
                          {cell.content}
                        </td>
                      ),
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {footnote !== undefined && <p className="disclaimerFootNote mt-2">{footnote}</p>}
        </div>
      )}
    </div>
  );
}
