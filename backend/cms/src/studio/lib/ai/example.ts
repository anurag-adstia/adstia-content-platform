/**
 * A page as plain text, to show the AI the site's tone, depth and structure
 * (studio-ai-knowledge.md §4.3): headings as "## …", paragraphs, list items as "- …", and the
 * prose in blocks (FAQ questions and answers, table cells, quick facts). Settings, ids, links,
 * colours and other data are left out. Pure.
 */

type Data = Record<string, unknown>;

const isRecord = (value: unknown): value is Data =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** Keys that hold data or settings, never prose. */
const NOT_PROSE =
  /^(id|padding|background|bg|color|colour|columns|cardGrid|_?id|blockType|blockName|slug|path|url|href|anchor|template|_status|site|folder|author|authors|image|media|icon|variant|tag|tags|layout|type|style|format|mode|direction|version|target|rel|newTab|width|height|size|align|textAlign|textFormat|textStyle|indent|language|code|email|phone|createdAt|updatedAt|publishedAt|lastPublishedAt|contentSize|isTemplate|aiGuide|breadcrumbs|fields|.*(Color|Colour|Size|Id|Url|Href|At|Padding|Align|Layout|Width|Height|Style))$/;

const URLISH = /^(https?:|mailto:|tel:|\/|#)/i;
const COLOURISH = /^(#[0-9a-f]{3,8}|rgba?\(|hsla?\(|var\()/i;

/** Fields whose text is a heading. */
const HEADING_KEY = /^(heading|title|customHeading|headline)$/;

/** A select's stored value ("large", "left", "h2"), not words for readers. */
const TOKEN = /^[a-z0-9_-]+$/;

const prose = (text: string) => {
  const value = text.trim();
  return value.length > 1 &&
    /[a-z]/i.test(value) &&
    !TOKEN.test(value) &&
    !URLISH.test(value) &&
    !COLOURISH.test(value)
    ? value.replace(/\s+/g, ' ')
    : '';
};

/** A table cell: any text, numbers and prices included. */
const cellText = (cell: unknown) =>
  (typeof cell === 'string' ? cell : isRecord(cell) ? String(cell.value ?? '') : '')
    .replace(/\s+/g, ' ')
    .trim();

/** Old table blocks' rows (`table_data.thead`, `tbody[].body`), one line each. */
function table(value: Data, out: string[]): void {
  const rows = [
    Array.isArray(value.thead) ? value.thead : [],
    ...(Array.isArray(value.tbody)
      ? value.tbody.map((row) => (isRecord(row) && Array.isArray(row.body) ? row.body : []))
      : []),
  ];
  for (const row of rows) {
    const cells = row.map(cellText).filter(Boolean);
    if (cells.length) out.push(cells.join(' | '));
  }
}

/** The text inside Lexical children, inline. */
function inline(children: unknown): string {
  if (!Array.isArray(children)) return '';
  return children
    .map((node) => {
      if (!isRecord(node)) return '';
      if (node.type === 'text') return String(node.text ?? '');
      if (node.type === 'linebreak') return ' ';
      return inline(node.children);
    })
    .join('');
}

function lexical(root: Data, out: string[]): void {
  const visit = (nodes: unknown) => {
    if (!Array.isArray(nodes)) return;
    for (const node of nodes) {
      if (!isRecord(node)) continue;
      switch (node.type) {
        case 'heading': {
          const text = prose(inline(node.children));
          if (text) out.push(`## ${text}`);
          break;
        }
        case 'paragraph':
        case 'quote': {
          const text = prose(inline(node.children));
          if (text) out.push(text);
          break;
        }
        case 'list':
          visit(node.children);
          break;
        case 'listitem': {
          const text = prose(inline(node.children));
          if (text) out.push(`- ${text}`);
          break;
        }
        case 'block':
        case 'inlineBlock':
          if (isRecord(node.fields)) walk(node.fields, out);
          break;
        case 'tablerow': {
          // A table row, one line: "cell | cell | cell".
          const cells = (Array.isArray(node.children) ? node.children : [])
            .map((cell) => (isRecord(cell) ? cellText(inline(cell.children)) : ''))
            .filter(Boolean);
          if (cells.length) out.push(cells.join(' | '));
          break;
        }
        default:
          visit(node.children);
      }
    }
  };
  visit(root.children);
}

function walk(value: unknown, out: string[], key = ''): void {
  if (key && NOT_PROSE.test(key)) return;
  if (typeof value === 'string') {
    const text = prose(value);
    if (!text) return;
    if (HEADING_KEY.test(key)) out.push(`## ${text}`);
    // Short labels in fields ("Compare Now", "Find Similar") are interface, not writing.
    else if (text.split(' ').length >= 3) out.push(text);
    return;
  }
  if (Array.isArray(value)) {
    for (const item of value) {
      walk(item, out);
    }
    return;
  }
  if (!isRecord(value)) return;
  if (Array.isArray(value.thead) || Array.isArray(value.tbody)) {
    table(value, out);
    return;
  }
  if (isRecord(value.root)) {
    lexical(value.root, out);
    return;
  }
  for (const [name, inner] of Object.entries(value)) walk(inner, out, name);
}

/** The page's text, cut to `max` characters (at a line end when it can be). */
export function exampleText(doc: Data, max = 6000): string {
  const out: string[] = [];
  const name = typeof doc.name === 'string' ? prose(doc.name) : '';
  if (name) out.push(`# ${name}`);
  const { name: _name, ...rest } = doc;
  walk(rest, out);
  // Repeated lines (cards of a widget, a heading echoed in its block) once.
  const seen = new Set<string>();
  const lines = out.filter((line) => !seen.has(line) && Boolean(seen.add(line)));
  let text = lines.join('\n');
  if (text.length > max) {
    const cut = text.slice(0, max);
    const end = cut.lastIndexOf('\n');
    text = `${end > max * 0.6 ? cut.slice(0, end) : cut}\n…`;
  }
  return text;
}
