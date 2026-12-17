/**
 * The Table block's grid and the footnotes of tables and charts as rich text (Lexical JSON),
 * and the conversions from the plain-text fields they replaced.
 *
 * Before: `table_data: { thead: [{ value }], tbody: [{ body: [{ value }] }] }` and a plain
 * `footnote` string, where `[text](url)` and bare https:// addresses were links.
 * After: `table` is rich text holding one Lexical table (header row first) and `footnote` is
 * rich text, so editors use the text toolbar (links, bold, colour, size...) in both.
 *
 * Used by the migration (20261214_table_rich_cells), the Storyblok importer and the AI builder.
 */

type Json = Record<string, unknown>;

const isRecord = (value: unknown): value is Json =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** Old plain cell / footnote text. */
export interface TableData {
  thead?: { value?: string | null }[] | null;
  tbody?: { body?: { value?: string | null }[] | null }[] | null;
}

// ── Inline links in old plain text ───────────────────────────────────────────────────────────

type InlinePart = { kind: 'text'; text: string } | { kind: 'link'; text: string; href: string };

const LINK_PATTERN = /\[([^\]\n]+)\]\(\s*([^)\s]+)\s*\)|(https?:\/\/[^\s<>()]+[^\s<>().,;:!?'"])/g;

/** The href when it is safe to link to (http(s), mailto:, tel:, /path, #anchor), else null. */
const safeHref = (href: string): string | null => {
  const value = href.trim();
  if (/^(https?:\/\/|mailto:|tel:)/i.test(value)) return value;
  if (/^\/(?!\/)/.test(value) || value.startsWith('#')) return value;
  return null;
};

/** Text split into plain runs and the `[text](url)` / bare-address links the website showed. */
export function inlineLinks(value: string): InlinePart[] {
  const parts: InlinePart[] = [];
  let last = 0;
  const push = (text: string) => {
    if (!text) return;
    const previous = parts[parts.length - 1];
    if (previous?.kind === 'text') previous.text += text;
    else parts.push({ kind: 'text', text });
  };
  for (const match of value.matchAll(LINK_PATTERN)) {
    const index = match.index ?? 0;
    push(value.slice(last, index));
    const [whole, label, target, bare] = match;
    const href = safeHref(bare ?? target ?? '');
    if (href) parts.push({ kind: 'link', text: bare ?? label!, href });
    else push(whole);
    last = index + whole.length;
  }
  push(value.slice(last));
  return parts;
}

// ── Lexical nodes, as Payload stores them ───────────────────────────────────────────────────

const textNode = (text: string): Json => ({
  mode: 'normal',
  text,
  type: 'text',
  style: '',
  detail: 0,
  format: 0,
  version: 1,
});

const linkNode = (text: string, href: string): Json => ({
  type: 'link',
  version: 3,
  format: '',
  indent: 0,
  direction: null,
  fields: { linkType: 'custom', url: href, newTab: /^https?:\/\//i.test(href) },
  children: [textNode(text)],
});

/** One line's inline nodes: text and links. */
const lineNodes = (line: string, links: boolean): Json[] =>
  links
    ? inlineLinks(line).map((part) =>
        part.kind === 'text' ? textNode(part.text) : linkNode(part.text, part.href),
      )
    : line
      ? [textNode(line)]
      : [];

/**
 * `links: false`: the text stays text, "[a](url)" and addresses too (text written by AI, which
 * may come from an attached file: no link is made from it without an editor).
 */
type TextOptions = { links?: boolean };

/** A paragraph of text; line breaks inside it stay line breaks. */
const paragraphNode = (text: string, links = true): Json => ({
  type: 'paragraph',
  format: '',
  indent: 0,
  version: 1,
  direction: null,
  textStyle: '',
  textFormat: 0,
  children: text
    .split(/\r?\n/)
    .flatMap((line, index) => [
      ...(index > 0 ? [{ type: 'linebreak', version: 1 }] : []),
      ...lineNodes(line, links),
    ]),
});

const rootOf = (children: Json[]): Json => ({
  root: { type: 'root', format: '', indent: 0, version: 1, direction: null, children },
});

/**
 * Old footnote text as rich text: one paragraph per blank-line-separated block, links kept.
 * Null when there is no text.
 */
export function plainRichText(
  text: string | null | undefined,
  { links = true }: TextOptions = {},
): Json | null {
  const value = (text ?? '').trim();
  if (!value) return null;
  return rootOf(value.split(/\r?\n\s*\r?\n/).map((block) => paragraphNode(block.trim(), links)));
}

const HEADER_ROW = 1;

const cellNode = (text: string, header: boolean, links: boolean): Json => ({
  type: 'tablecell',
  format: '',
  indent: 0,
  version: 1,
  direction: null,
  colSpan: 1,
  rowSpan: 1,
  headerState: header ? HEADER_ROW : 0,
  backgroundColor: null,
  children: [paragraphNode(text.trim(), links)],
});

const rowNode = (cells: string[], header: boolean, links = true): Json => ({
  type: 'tablerow',
  format: '',
  indent: 0,
  version: 1,
  direction: null,
  children: cells.map((cell) => cellNode(cell, header, links)),
});

/** Rows of cell text as rich text holding one table; the first row is the header row. */
export function tableRichText(
  header: string[],
  rows: string[][],
  { links = true }: TextOptions = {},
): Json {
  // The studio's table tools work on a full grid: short rows are padded with empty cells.
  const columns = Math.max(1, header.length, ...rows.map((row) => row.length));
  const pad = (cells: string[]) => [
    ...cells,
    ...Array.from({ length: columns - cells.length }, () => ''),
  ];
  const tableRows = [
    ...(header.length ? [rowNode(pad(header), true, links)] : []),
    ...rows.map((row) => rowNode(pad(row), false, links)),
  ];
  return rootOf([
    {
      type: 'table',
      format: '',
      indent: 0,
      version: 1,
      direction: null,
      children: tableRows.length ? tableRows : [rowNode(pad([]), false)],
    },
  ]);
}

/** The old `table_data` group as rich text; null when it has no cells. */
export function tableDataRichText(data: unknown): Json | null {
  if (!isRecord(data)) return null;
  const text = (cell: unknown) =>
    isRecord(cell) && typeof cell.value === 'string' ? cell.value : '';
  const header = Array.isArray(data.thead) ? data.thead.map(text) : [];
  const rows = Array.isArray(data.tbody)
    ? data.tbody.map((row) => (isRecord(row) && Array.isArray(row.body) ? row.body.map(text) : []))
    : [];
  if (!header.length && !rows.some((row) => row.length)) return null;
  return tableRichText(header, rows);
}

/** A new Table block's grid: a header row and two rows of three empty cells. */
export const emptyTable = (): Json =>
  tableRichText(
    ['', '', ''],
    [
      ['', '', ''],
      ['', '', ''],
    ],
  );

/**
 * Why a table-only field's value is refused, or null when it is fine: one table at most, and
 * nothing beside it but empty paragraphs (no text, lists or images outside it). Empty values
 * are fine.
 */
export function tableOnlyProblem(value: unknown): string | null {
  const root = isRecord(value) && isRecord(value.root) ? value.root : null;
  const nodes = (Array.isArray(root?.children) ? root.children : []).filter(isRecord);
  const tables = nodes.filter((node) => node.type === 'table');
  if (tables.length > 1) return 'The table field holds one table.';
  const other = nodes.some(
    (node) => node.type !== 'table' && !(node.type === 'paragraph' && plainOf(node).trim() === ''),
  );
  return other ? 'Only the table goes here: put other text in the description or footnote.' : null;
}

// ── Back to plain text (the migration's down) ────────────────────────────────────────────────

/** A node's text: links as `[text](url)`, line breaks and paragraphs as new lines. */
function plainOf(node: unknown): string {
  if (!isRecord(node)) return '';
  if (node.type === 'text') return String(node.text ?? '');
  if (node.type === 'linebreak') return '\n';
  const inner = (Array.isArray(node.children) ? node.children : []).map(plainOf);
  if (node.type === 'link' && isRecord(node.fields) && typeof node.fields.url === 'string') {
    return `[${inner.join('')}](${node.fields.url})`;
  }
  const blocky = node.type === 'root' || node.type === 'tablecell' || node.type === 'listitem';
  return inner.join(blocky ? '\n' : '');
}

/** Rich text's text, links written `[text](url)`. Empty when there is none. */
export const richTextPlain = (value: unknown): string =>
  isRecord(value) ? plainOf(value.root).trim() : typeof value === 'string' ? value : '';

/** The first table in rich text as the old `table_data` group. */
export function richTextTableData(value: unknown): {
  thead: { value: string }[];
  tbody: { body: { value: string }[] }[];
} {
  const out: ReturnType<typeof richTextTableData> = { thead: [], tbody: [] };
  const root = isRecord(value) && isRecord(value.root) ? value.root : null;
  const table = (Array.isArray(root?.children) ? root.children : []).find(
    (node) => isRecord(node) && node.type === 'table',
  ) as Json | undefined;
  const rows = (Array.isArray(table?.children) ? table.children : []).filter(isRecord);
  rows.forEach((row, index) => {
    const cells = (Array.isArray(row.children) ? row.children : []).filter(isRecord);
    const values = cells.map((cell) => ({ value: plainOf(cell).trim() }));
    const header =
      index === 0 &&
      cells.length > 0 &&
      cells.every(
        (cell) => typeof cell.headerState === 'number' && (cell.headerState & HEADER_ROW) !== 0,
      );
    if (header) out.thead = values;
    else out.tbody.push({ body: values });
  });
  return out;
}

// ── Whole documents ─────────────────────────────────────────────────────────────────────────

const CHART_BLOCKS = new Set(['chartBarGrouped', 'chartBarHorizontal', 'chartCircle']);

/**
 * Converts, in place, every Table block (`table_data` → `table`, plain footnote → rich text)
 * and every chart's plain footnote found anywhere in `value`. True when something changed.
 */
export function upgradeTablesIn(value: unknown): boolean {
  let changed = false;
  const visit = (node: unknown) => {
    if (Array.isArray(node)) {
      for (const item of node) visit(item);
      return;
    }
    if (!isRecord(node)) return;
    if (node.blockType === 'simpleTable') {
      if ('table_data' in node) {
        if (!isRecord(node.table)) node.table = tableDataRichText(node.table_data);
        delete node.table_data;
        changed = true;
      }
      if (typeof node.footnote === 'string') {
        node.footnote = plainRichText(node.footnote);
        changed = true;
      }
    } else if (CHART_BLOCKS.has(String(node.blockType)) && typeof node.footnote === 'string') {
      node.footnote = plainRichText(node.footnote);
      changed = true;
    }
    for (const inner of Object.values(node)) visit(inner);
  };
  visit(value);
  return changed;
}

/** The reverse of upgradeTablesIn, for the migration's down. True when something changed. */
export function downgradeTablesIn(value: unknown): boolean {
  let changed = false;
  const visit = (node: unknown) => {
    if (Array.isArray(node)) {
      for (const item of node) visit(item);
      return;
    }
    if (!isRecord(node)) return;
    const table = node.blockType === 'simpleTable';
    if (table || CHART_BLOCKS.has(String(node.blockType))) {
      if (table && 'table' in node) {
        node.table_data = richTextTableData(node.table);
        delete node.table;
        changed = true;
      }
      if (isRecord(node.footnote) || node.footnote === null) {
        node.footnote = richTextPlain(node.footnote);
        changed = true;
      }
    }
    for (const inner of Object.values(node)) visit(inner);
  };
  visit(value);
  return changed;
}
