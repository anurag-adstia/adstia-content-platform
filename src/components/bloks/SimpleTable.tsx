import { storyblokEditable, SbBlokData } from "@storyblok/react";
import RichTextRenderer from "@/components/ui/RichTextRenderer";

interface TableColumn {
  _uid: string;
  value: string;
  component: string;
}

interface TableRow {
  _uid: string;
  body: TableColumn[];
  component: string;
}

interface TableData {
  thead: TableColumn[];
  tbody: TableRow[];
  fieldtype: "table";
}

interface SimpleTableBlok extends SbBlokData {
  _uid: string;
  component: "simpleTable";
  title?: string;
  description?: any;
  footnote?: string;
  table_data?: TableData;
}

export default function SimpleTable({ blok }: { blok: SimpleTableBlok }) {
  const editable = storyblokEditable(blok);
  return (
    <div {...editable} className={`simpleTable ContentSection--default`}>
      {blok.title && <h4 className="headingXS mb-4">{blok.title}</h4>}
      {blok.description && <RichTextRenderer content={blok.description} />}
      {blok.table_data && (
        <div className="tableWrapper">
          <div className="border-primary-400 max-h-112.25 overflow-auto rounded-2xl border">
            <table className="min-w-full border-collapse text-left">
              <thead className="sticky top-0 z-10 shadow-md">
                <tr className="">
                  {blok.table_data.thead.map((th) => (
                    <th
                      key={th._uid}
                      className="border-primary-200 bg-primary-50 paragraphSM-bold text-primary-400 border-r border-b px-[16px] py-[12px] last:border-r-0"
                    >
                      {th.value}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {blok.table_data.tbody.map((tr) => (
                  <tr
                    key={tr._uid}
                    className="odd:bg-neutrals-50 even:bg-neutrals-200 border-b border-neutral-100 last:border-0"
                  >
                    {tr.body.map((td) => (
                      <td
                        key={td._uid}
                        className="p text-neutrals-600 paragraphSM border-r border-b border-neutral-200 px-[16px] py-[6px]"
                      >
                        {td.value}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {blok.footnote && <p className="disclaimerFootNote mt-2">{blok.footnote}</p>}
        </div>
      )}
    </div>
  );
}
