import { Fragment, type ReactNode } from 'react';

import { BlockRenderer } from '@/components/blocks/BlockRenderer';
import type { BlockContext, BlockData } from '@/components/blocks/types';
import { linkTargetProps, safeHref } from '@/lib/content/links';
import { LINKS_CLASS } from '@/lib/content/linkStyle';
import { mediaAlt, mediaUrl, asMedia } from '@/lib/content/media';
import { docPath } from '@/lib/content/paths';
import { fluidImage } from '@/utils/responsiveImage';

/**
 * Renders Payload (Lexical) rich text on the server.
 *
 * The HTML matches what the Storyblok renderer (storyblok-rich-text-react-renderer) produced,
 * so existing CSS keeps working: plain p, h1–h6, ul/ol with each li's text in a <p>, blockquote
 * with a <p>, hr, br, img, b/i/s/u/code/sub/sup, and a with href and target. No wrapper element
 * and no classes. Centred, right-aligned and justified text gets a text-align style; left is the
 * default and gets none, so text inside a centred section still follows the section. Empty paragraphs render nothing. Embedded blocks render with BlockRenderer.
 *
 * A server component: rich text was previously rendered on the client too, which caused
 * hydration mismatches (known issue K2).
 */

type LexicalNode = {
  type: string;
  children?: LexicalNode[];
  [key: string]: unknown;
};

type RichTextValue = { root?: { children?: LexicalNode[] } } | null | undefined;

type Props = {
  value: RichTextValue | unknown;
  /** Passed to embedded blocks, as the Storyblok renderer did. */
  context?: BlockContext;
};

export function RichText({ value, context = {} }: Props) {
  const nodes = (value as RichTextValue)?.root?.children;
  if (!nodes?.length) return null;
  return <>{renderNodes(nodes, context)}</>;
}

/**
 * Rich text inside a line of its own (a table cell, a footnote): paragraphs render as their
 * text with a line break between them, no <p>, so it looks like the plain text it replaced.
 * Lists and other blocks render as usual.
 */
export function RichTextInline({ value, context = {} }: Props) {
  const nodes = (value as RichTextValue)?.root?.children;
  if (!nodes?.length) return null;
  return <>{renderInline(nodes, context)}</>;
}

/** Whether rich text has any text (or other content) to show. */
export function hasInlineContent(value: unknown): boolean {
  const nodes = (value as RichTextValue)?.root?.children;
  return Boolean(nodes?.length && renderInline(nodes, {}));
}

const renderInline = (nodes: LexicalNode[] | undefined, ctx: BlockContext): ReactNode[] | null => {
  const out: ReactNode[] = [];
  let lastParagraph = false;
  for (const node of nodes ?? []) {
    const rendered =
      node.type === 'paragraph' ? renderNodes(node.children, ctx) : renderNode(node, ctx);
    if (rendered == null) continue;
    const paragraph = node.type === 'paragraph';
    if (paragraph && lastParagraph) out.push(<br key={`br${out.length}`} />);
    out.push(<Fragment key={out.length}>{rendered}</Fragment>);
    lastParagraph = paragraph;
  }
  return out.length ? out : null;
};

/**
 * A footnote: rich text drawn inline, or (content not yet migrated) its old plain text.
 * Undefined when there is nothing to show.
 */
export function inlineNote(value: unknown, context: BlockContext = {}): ReactNode | undefined {
  if (typeof value === 'string') return value.trim() ? value : undefined;
  return hasInlineContent(value) ? <RichTextInline value={value} context={context} /> : undefined;
}

/** A table cell as the site draws it: its content, alignment, header state and span. */
export type TableCell = {
  content: ReactNode;
  align?: 'center' | 'right' | 'justify';
  /** A cell of a header column (the first column, made a header in the studio): a <th>. */
  header?: boolean;
  colSpan?: number;
  rowSpan?: number;
};

const HEADER_COLUMN = 2;

/** The first table in rich text, as a header row (if any) and body rows of cells. */
export function richTextTable(
  value: unknown,
  ctx: BlockContext = {},
): { head: TableCell[] | null; rows: TableCell[][] } | null {
  const table = (value as RichTextValue)?.root?.children?.find((node) => node.type === 'table');
  const rows = (table?.children ?? []).filter((row) => row.type === 'tablerow');
  if (!rows.length) return null;
  const cellsOf = (row: LexicalNode): TableCell[] =>
    (row.children ?? [])
      .filter((cell) => cell.type === 'tablecell')
      .map((cell) => {
        // The cell's alignment is its first paragraph's (the studio aligns the text in it).
        const first = cell.children?.find((child) => child.type === 'paragraph');
        const align = first ? alignStyle(first)?.textAlign : undefined;
        const header =
          typeof cell.headerState === 'number' && (cell.headerState & HEADER_COLUMN) !== 0;
        return {
          content: renderInline(cell.children, ctx),
          ...(align ? { align } : {}),
          ...(header ? { header } : {}),
          ...(span(cell.colSpan) ? { colSpan: span(cell.colSpan) } : {}),
          ...(span(cell.rowSpan) ? { rowSpan: span(cell.rowSpan) } : {}),
        };
      });
  const first = rows[0]!.children ?? [];
  const headRow =
    first.length > 0 &&
    first.every(
      (cell) => typeof cell.headerState === 'number' && (cell.headerState & HEADER_ROW) !== 0,
    );
  return {
    head: headRow ? cellsOf(rows[0]!) : null,
    rows: (headRow ? rows.slice(1) : rows).map(cellsOf),
  };
}

// Lexical text format bit flags, outermost element first.
const FORMATS: [bit: number, Tag: 'b' | 'i' | 's' | 'u' | 'code' | 'sub' | 'sup' | 'mark'][] = [
  [1, 'b'],
  [2, 'i'],
  [4, 's'],
  [8, 'u'],
  [16, 'code'],
  [32, 'sub'],
  [64, 'sup'],
  [128, 'mark'],
];

const INLINE = new Set(['text', 'link', 'autolink', 'linebreak', 'tab']);

/** Renders nodes; null when nothing renders (so empty paragraphs disappear, as before). */
const renderNodes = (nodes: LexicalNode[] | undefined, ctx: BlockContext): ReactNode[] | null => {
  const out: ReactNode[] = [];
  for (const node of nodes ?? []) {
    const rendered = renderNode(node, ctx);
    if (rendered != null) out.push(<Fragment key={out.length}>{rendered}</Fragment>);
  }
  return out.length ? out : null;
};

/** Text colour from a text node's style ("color: #077DFF;"), or null. */
const textColor = (style: unknown): string | null =>
  typeof style === 'string'
    ? (/(?:^|;)\s*color:\s*([^;]+)/.exec(style)?.[1]?.trim() ?? null)
    : null;

/**
 * The studio's text sizes (Size menu): relative to the text around, so they suit any block.
 * Only these values are drawn; anything else in a style is ignored.
 */
const FONT_SIZES = new Set(['0.875em', '1.25em']);

/** Text size from a text node's style ("font-size: 1.25em;"), or null. */
const textSize = (style: unknown): string | null => {
  if (typeof style !== 'string') return null;
  const size = /(?:^|;)\s*font-size:\s*([^;]+)/.exec(style)?.[1]?.trim() ?? null;
  return size && FONT_SIZES.has(size) ? size : null;
};

/**
 * Text with its formats, in a span when it has a colour or a size (Storyblok's text colour mark,
 * rendered as <span style="color:…"> around the formatting).
 */
const renderText = (node: LexicalNode): ReactNode => {
  const format = typeof node.format === 'number' ? node.format : 0;
  const text = FORMATS.reduceRight<ReactNode>(
    (children, [bit, Tag]) => (format & bit ? <Tag>{children}</Tag> : children),
    String(node.text ?? ''),
  );
  const color = textColor(node.style);
  const fontSize = textSize(node.style);
  if (!color && !fontSize) return text;
  return (
    <span style={{ ...(color ? { color } : {}), ...(fontSize ? { fontSize } : {}) }}>{text}</span>
  );
};

/** text-align for a paragraph, heading, list item or quote with a non-default alignment. */
const alignStyle = (
  node: LexicalNode,
): { textAlign: 'center' | 'right' | 'justify' } | undefined => {
  switch (node.format) {
    case 'center':
    case 'justify':
      return { textAlign: node.format };
    case 'right':
    case 'end':
      return { textAlign: 'right' };
    default:
      return undefined;
  }
};

/** href of a link node; a page link with a section ends in "#anchor" (studio-admin.md §22). */
const linkHref = (fields: Record<string, unknown> | undefined): string => {
  if (!fields) return '#';
  if (fields.linkType === 'internal') {
    const doc = (fields.doc as { value?: unknown } | undefined)?.value;
    const anchor =
      typeof fields.anchor === 'string' ? fields.anchor.trim().replace(/^#+/, '').trim() : '';
    const path = docPath(doc);
    if (!anchor) return path ?? '#';
    return `${path ?? ''}#${anchor}`;
  }
  return safeHref(typeof fields.url === 'string' ? fields.url : null) ?? '#';
};

/**
 * Content of a list item or quote: runs of inline nodes are wrapped in <p>, as Storyblok stored
 * them; child paragraphs, headings and lists (items and quotes with several paragraphs, the
 * "Quick Answer" quotes with a heading) render as themselves.
 */
const renderParagraphs = (node: LexicalNode, ctx: BlockContext): ReactNode[] => {
  const parts: ReactNode[] = [];
  let run: LexicalNode[] = [];
  const flush = () => {
    const inline = renderNodes(run, ctx);
    if (inline) parts.push(<p key={parts.length}>{inline}</p>);
    run = [];
  };
  for (const child of node.children ?? []) {
    if (INLINE.has(child.type)) {
      run.push(child);
    } else {
      flush();
      parts.push(<Fragment key={parts.length}>{renderNode(child, ctx)}</Fragment>);
    }
  }
  flush();
  return parts;
};

const renderListItem = (node: LexicalNode, ctx: BlockContext): ReactNode => {
  const parts = renderParagraphs(node, ctx);
  // An indented list is stored as an item holding only that list (Lexical): the item has no
  // bullet of its own, or it would show "• •" before the nested items (as Payload renders it).
  const nested =
    Boolean(node.children?.length) && node.children!.every((child) => child.type === 'list');
  const style = nested ? { ...alignStyle(node), listStyleType: 'none' } : alignStyle(node);
  return <li style={style}>{parts.length ? parts : null}</li>;
};

// Lexical's header states: 1 a header row, 2 a header column, 3 both.
const HEADER_ROW = 1;
const isHeader = (cell: LexicalNode) =>
  typeof cell.headerState === 'number' && cell.headerState > 0;
const span = (value: unknown) => (typeof value === 'number' && value > 1 ? value : undefined);

/**
 * A table in the text (studio-admin.md §23), styled as the Simple Table block: a bordered,
 * rounded box that scrolls sideways on small screens. A first row of header cells becomes the
 * <thead>; other header cells (a header column) are <th scope="row">.
 */
function renderTable(node: LexicalNode, ctx: BlockContext): ReactNode {
  const rows = (node.children ?? []).filter((row) => row.type === 'tablerow');
  if (!rows.length) return null;
  const first = rows[0]!.children ?? [];
  const headRow =
    first.length > 0 &&
    first.every(
      (cell) => typeof cell.headerState === 'number' && (cell.headerState & HEADER_ROW) !== 0,
    );
  const cells = (row: LexicalNode, inHead: boolean) =>
    (row.children ?? [])
      .filter((cell) => cell.type === 'tablecell')
      .map((cell, index) => {
        const content = renderNodes(cell.children, ctx);
        const spans = { colSpan: span(cell.colSpan), rowSpan: span(cell.rowSpan) };
        return inHead ? (
          <th
            key={index}
            scope="col"
            {...spans}
            className="border-primary-200 bg-primary-50 paragraphSM-bold text-primary-400 border-r border-b px-[16px] py-[12px] align-top last:border-r-0"
          >
            {content}
          </th>
        ) : isHeader(cell) ? (
          <th
            key={index}
            scope="row"
            {...spans}
            className="bg-primary-50 paragraphSM-bold text-primary-400 border-r border-b border-neutral-200 px-[16px] py-[6px] align-top"
          >
            {content}
          </th>
        ) : (
          <td
            key={index}
            {...spans}
            className="text-neutrals-600 paragraphSM border-r border-b border-neutral-200 px-[16px] py-[6px] align-top last:border-r-0"
          >
            {content}
          </td>
        );
      });
  const body = headRow ? rows.slice(1) : rows;
  return (
    <div className={`tableWrapper my-4 ${LINKS_CLASS}`}>
      <div className="border-primary-400 overflow-x-auto rounded-2xl border">
        <table className="min-w-full border-collapse text-left">
          {headRow && (
            <thead>
              <tr>{cells(rows[0]!, true)}</tr>
            </thead>
          )}
          <tbody>
            {body.map((row, index) => (
              <tr
                key={index}
                className="odd:bg-neutrals-50 even:bg-neutrals-200 border-b border-neutral-100 last:border-0"
              >
                {cells(row, false)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function renderNode(node: LexicalNode, ctx: BlockContext): ReactNode {
  switch (node.type) {
    case 'text':
      return renderText(node);
    case 'linebreak':
      return <br />;
    case 'tab':
      return '\t';
    case 'link':
    case 'autolink': {
      const fields = node.fields as Record<string, unknown> | undefined;
      return (
        <a href={linkHref(fields)} {...linkTargetProps(Boolean(fields?.newTab))}>
          {renderNodes(node.children, ctx)}
        </a>
      );
    }
    case 'paragraph': {
      const children = renderNodes(node.children, ctx);
      return children ? <p style={alignStyle(node)}>{children}</p> : null;
    }
    case 'heading': {
      const children = renderNodes(node.children, ctx);
      const tag = typeof node.tag === 'string' && /^h[1-6]$/.test(node.tag) ? node.tag : 'h2';
      const Heading = tag as 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6';
      // Empty headings render too, as the Storyblok renderer did (they keep their margins).
      return <Heading style={alignStyle(node)}>{children}</Heading>;
    }
    case 'list': {
      if (node.listType === 'number') {
        // A numbered list pasted from 3 on keeps counting from 3.
        const start = typeof node.start === 'number' && node.start > 1 ? node.start : undefined;
        return <ol start={start}>{renderNodes(node.children, ctx)}</ol>;
      }
      return <ul>{renderNodes(node.children, ctx)}</ul>;
    }
    case 'listitem':
      return renderListItem(node, ctx);
    case 'quote': {
      const parts = renderParagraphs(node, ctx);
      return parts.length ? <blockquote style={alignStyle(node)}>{parts}</blockquote> : null;
    }
    case 'horizontalrule':
      return <hr />;
    case 'table':
      return renderTable(node, ctx);
    case 'upload': {
      const media = asMedia(node.value);
      if (!media?.url) return null;
      // Images sat inside paragraphs in Storyblok, so the renderer output <p><img></p>; Lexical
      // keeps uploads at the top level, and the <p> is added back here.
      return (
        <p>
          {/* eslint-disable-next-line @next/next/no-img-element -- same plain <img> the Storyblok renderer output */}
          <img
            {...fluidImage(mediaUrl(media), '(min-width: 1024px) 800px, 100vw')}
            alt={mediaAlt(media)}
            title={media.title ?? undefined}
          />
        </p>
      );
    }
    case 'block': {
      const fields = node.fields as BlockData | undefined;
      return fields?.blockType ? <BlockRenderer block={fields} context={ctx} /> : null;
    }
    default:
      // Unknown container nodes: render their content rather than lose it.
      return renderNodes(node.children, ctx);
  }
}
