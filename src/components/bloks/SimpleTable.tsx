import { storyblokEditable, SbBlokData } from "@storyblok/react";
import RichTextRenderer from "@/components/ui/RichTextRenderer";

import SimpleTableView from "./SimpleTableView";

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
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- Storyblok rich text
  description?: any;
  footnote?: string;
  table_data?: TableData;
}

/** Storyblok simpleTable. */
export default function SimpleTable({ blok }: { blok: SimpleTableBlok }) {
  const table = blok.table_data;
  return (
    <SimpleTableView
      title={blok.title}
      description={blok.description ? <RichTextRenderer content={blok.description} /> : undefined}
      table={
        table
          ? {
              head: table.thead.map((th) => ({ key: th._uid, value: th.value })),
              rows: table.tbody.map((tr) => ({
                key: tr._uid,
                cells: tr.body.map((td) => ({ key: td._uid, value: td.value })),
              })),
            }
          : null
      }
      footnote={blok.footnote}
      editable={storyblokEditable(blok) as Record<string, string>}
    />
  );
}
