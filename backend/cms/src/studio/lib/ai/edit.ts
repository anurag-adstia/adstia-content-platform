import { evaluateShowRule, isContentBlockSlug } from '@adstia/blocks';
import type { StudioField, StudioSchema } from '@adstia/sdk';

import { embeddedBlocks } from '@/studio/lib/display';
import { blockLabel, fieldLabel, humanize } from '@/studio/lib/selection';
import { getIn } from '@/studio/lib/values';

import { assistable, isHeadingField, lengthLimitOf } from './assist';
import {
  AI_QUESTION_ROUNDS,
  AI_QUESTIONS_MAX,
  AI_SECTION_KINDS,
  barNumber,
  FORMAT_MARKER,
  type AiEditText,
  type AiPageEditChange,
  type AiPageEditRequest,
  type AiSectionKind,
  type AiTurn,
} from './types';

/**
 * The AI tab (docs/architecture/studio-ai.md §6). The browser collects the texts in scope and
 * keeps, for each opaque id it sends, where that text is (`EditTarget`); the server checks the
 * request and tidies the answer. No server-only imports: both sides use this file.
 */

type Data = Record<string, unknown>;
type SectionContent = Extract<AiPageEditChange, { kind: 'section' }>['content'];
type Checked<T> = { ok: true; value: T } | { ok: false; message: string };

export const MAX_TEXTS = 200;
export const MAX_CHANGES = 30;
const TEXT_MAX = 5000;
const INSTRUCTION_MAX = 1000;
const SHORT_MAX = 200;
const LONG_MAX = 500;
const PARAGRAPH_MAX = 2000;
/** Paragraphs (list items and sub-headings count as one each) in one new section. */
const PARAGRAPHS_MAX = 40;
const NOTE_MAX = 1500;

/** At most `max` characters, ended at a sentence when it has to be cut. */
const sentences = (value: unknown, max: number) => {
  const text = str(value, Number.MAX_SAFE_INTEGER);
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const end = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('? '), cut.lastIndexOf('! '));
  return end > max / 2 ? cut.slice(0, end + 1) : `${cut.slice(0, cut.lastIndexOf(' '))}…`;
};

const isRecord = (value: unknown): value is Data =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const str = (value: unknown, max: number) =>
  typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, max) : '';

/** Keeps line breaks (a textarea's text). */
const prose = (value: unknown, max: number) =>
  typeof value === 'string' ? value.trim().slice(0, max) : '';

const join = (base: string, name: string) => (base ? `${base}.${name}` : name);

// ── Headings in rich text ────────────────────────────────────────────────────────────────────

/**
 * The heading's text when it is plain text only, all of it formatted alike (no links or other
 * inline nodes, no bold word in it: rewording would lose that), else null.
 */
function plainHeadingText(node: unknown): string | null {
  if (!isRecord(node) || node.type !== 'heading' || !Array.isArray(node.children)) return null;
  if (node.children.length === 0) return null;
  let text = '';
  const first = node.children[0] as Data | undefined;
  for (const child of node.children) {
    if (!isRecord(child) || child.type !== 'text' || typeof child.text !== 'string') return null;
    if (
      (child.format ?? 0) !== (first?.format ?? 0) ||
      (child.style ?? '') !== (first?.style ?? '')
    ) {
      return null;
    }
    text += child.text;
  }
  return text.trim() ? text : null;
}

/** The headings at the top level of a rich-text value AI may reword: their index and text. */
export function richHeadings(value: unknown): { index: number; text: string }[] {
  if (!isRecord(value) || !isRecord(value.root) || !Array.isArray(value.root.children)) return [];
  return value.root.children.flatMap((node, index) => {
    const text = plainHeadingText(node);
    return text === null ? [] : [{ index, text }];
  });
}

/**
 * The rich text with the heading at `index` saying `text`, its first text's formatting kept;
 * null when that heading is no longer there as it was (`before`).
 */
export function withHeadingText(
  value: unknown,
  index: number,
  before: string,
  text: string,
): Data | null {
  if (!isRecord(value) || !isRecord(value.root) || !Array.isArray(value.root.children)) {
    return null;
  }
  const node = value.root.children[index];
  if (plainHeadingText(node) !== before) return null;
  const heading = node as Data;
  const first = (heading.children as Data[])[0]!;
  const children = [...value.root.children];
  children[index] = { ...heading, children: [{ ...first, text }] };
  return { ...value, root: { ...value.root, children } };
}

// ── Paragraphs and list items in rich text (template fill only) ─────────────────────────────

/**
 * The text of a paragraph or list item that can be replaced without losing anything: only text
 * children, all with the same formatting (no links, no mixed bold). Else null.
 */
function plainNodeText(node: unknown, type: 'paragraph' | 'listitem'): string | null {
  if (!isRecord(node) || node.type !== type || !Array.isArray(node.children)) return null;
  if (node.children.length === 0) return null;
  let text = '';
  let format: unknown;
  for (const [index, child] of node.children.entries()) {
    if (!isRecord(child) || child.type !== 'text' || typeof child.text !== 'string') return null;
    if (index === 0) format = child.format;
    else if (child.format !== format) return null;
    text += child.text;
  }
  return text.trim() ? text : null;
}

/** Top-level paragraphs (`item` null) and items of top-level lists AI may rewrite. */
export function richParagraphs(
  value: unknown,
): { index: number; item: number | null; text: string }[] {
  if (!isRecord(value) || !isRecord(value.root) || !Array.isArray(value.root.children)) return [];
  type Found = { index: number; item: number | null; text: string };
  return value.root.children.flatMap((node, index): Found[] => {
    if (isRecord(node) && node.type === 'list' && Array.isArray(node.children)) {
      return node.children.flatMap((child, item) => {
        const text = plainNodeText(child, 'listitem');
        return text === null ? [] : [{ index, item, text }];
      });
    }
    const text = plainNodeText(node, 'paragraph');
    return text === null ? [] : [{ index, item: null, text }];
  });
}

/** The rich text with that paragraph or list item saying `text`; null when it changed. */
export function withParagraphText(
  value: unknown,
  index: number,
  item: number | null,
  before: string,
  text: string,
): Data | null {
  if (!isRecord(value) || !isRecord(value.root) || !Array.isArray(value.root.children)) {
    return null;
  }
  const children = [...value.root.children];
  const replace = (node: Data) => {
    const first = (node.children as Data[])[0]!;
    return { ...node, children: [{ ...first, text }] };
  };
  const node = children[index];
  if (item === null) {
    if (plainNodeText(node, 'paragraph') !== before) return null;
    children[index] = replace(node as Data);
  } else {
    if (!isRecord(node) || !Array.isArray(node.children)) return null;
    const items = [...node.children];
    if (plainNodeText(items[item], 'listitem') !== before) return null;
    items[item] = replace(items[item] as Data);
    children[index] = { ...node, children: items };
  }
  return { ...value, root: { ...value.root, children } };
}

// ── Table cells in rich text ────────────────────────────────────────────────────────────────

/**
 * A cell's text when it can be replaced without losing anything: one paragraph of plain text
 * (no links, line breaks or mixed formatting), or empty. Else null.
 */
function plainCellText(cell: unknown): string | null {
  if (!isRecord(cell) || cell.type !== 'tablecell' || !Array.isArray(cell.children)) return null;
  if (cell.children.length !== 1) return null;
  const paragraph = cell.children[0];
  if (!isRecord(paragraph) || paragraph.type !== 'paragraph') return null;
  if (!Array.isArray(paragraph.children)) return null;
  if (paragraph.children.length === 0) return '';
  let text = '';
  let format: unknown;
  for (const [index, child] of paragraph.children.entries()) {
    if (!isRecord(child) || child.type !== 'text' || typeof child.text !== 'string') return null;
    if (index === 0) format = child.format;
    else if (child.format !== format) return null;
    text += child.text;
  }
  return text;
}

const HEADER_ROW = 1;

/** The cells of top-level tables AI may rewrite (the Table block's grid, tables in text). */
export function richTableCells(value: unknown): {
  index: number;
  row: number;
  column: number;
  header: boolean;
  text: string;
}[] {
  if (!isRecord(value) || !isRecord(value.root) || !Array.isArray(value.root.children)) return [];
  return value.root.children.flatMap((table, index) => {
    if (!isRecord(table) || table.type !== 'table' || !Array.isArray(table.children)) return [];
    return table.children.flatMap((row, rowIndex) =>
      isRecord(row) && Array.isArray(row.children)
        ? row.children.flatMap((cell, column) => {
            const text = plainCellText(cell);
            if (text === null) return [];
            const header =
              isRecord(cell) &&
              typeof cell.headerState === 'number' &&
              (cell.headerState & HEADER_ROW) !== 0;
            return [{ index, row: rowIndex, column, header, text }];
          })
        : [],
    );
  });
}

/** The rich text with that table cell saying `text`; null when the cell changed (`before`). */
export function withCellText(
  value: unknown,
  index: number,
  row: number,
  column: number,
  before: string,
  text: string,
): Data | null {
  if (!isRecord(value) || !isRecord(value.root) || !Array.isArray(value.root.children)) {
    return null;
  }
  const table = value.root.children[index];
  if (!isRecord(table) || table.type !== 'table' || !Array.isArray(table.children)) return null;
  const rowNode = table.children[row];
  if (!isRecord(rowNode) || !Array.isArray(rowNode.children)) return null;
  const cell = rowNode.children[column];
  if (plainCellText(cell) !== before) return null;
  const cellNode = cell as Data;
  const paragraph = (cellNode.children as Data[])[0]!;
  const first = (paragraph.children as Data[])[0];
  const textNode = {
    mode: 'normal',
    style: '',
    detail: 0,
    format: 0,
    version: 1,
    ...first,
    type: 'text',
    text,
  };
  const cells = [...rowNode.children];
  cells[column] = { ...cellNode, children: [{ ...paragraph, children: text ? [textNode] : [] }] };
  const rows = [...table.children];
  rows[row] = { ...rowNode, children: cells };
  const children = [...value.root.children];
  children[index] = { ...table, children: rows };
  return { ...value, root: { ...value.root, children } };
}

// ── Texts in scope ───────────────────────────────────────────────────────────────────────────

/** Where an id's text is, and what it said when it was sent (a later edit wins over AI). */
export type EditTarget =
  | { kind: 'field'; path: string; before: string; hardMax?: number }
  | { kind: 'heading'; path: string; index: number; before: string }
  | { kind: 'paragraph'; path: string; index: number; item: number | null; before: string }
  | { kind: 'cell'; path: string; index: number; row: number; column: number; before: string };

/** Template fill (studio-ai-knowledge.md §5): paragraphs too, no empty texts, more of them. */
export interface CollectOptions {
  paragraphs?: boolean;
  skipEmpty?: boolean;
  max?: number;
}

/**
 * The texts AI may change: text fields ✨ offers (§5), empty ones included, and plain headings
 * in rich text, in page order. `scope` null: the whole page; else that block or row and what
 * is inside it. Hidden fields, and fields whose show rule is false, are left out.
 */
export function collectTexts(
  schema: StudioSchema,
  doc: Data,
  scope: string | null,
  collection: 'pages' | 'authors',
  options: CollectOptions = {},
): { texts: AiEditText[]; targets: Map<string, EditTarget> } {
  const max = options.max ?? MAX_TEXTS;
  const texts: AiEditText[] = [];
  const targets = new Map<string, EditTarget>();
  const inScope = (path: string) =>
    scope === null ||
    path === scope ||
    path.startsWith(`${scope}.`) ||
    path.startsWith(`${scope}#`);
  const add = (text: Omit<AiEditText, 'id'>, target: EditTarget) => {
    if (texts.length >= max) return;
    if (options.skipEmpty && !text.text.trim()) return;
    const id = `t${texts.length + 1}`;
    texts.push({ id, ...text });
    targets.set(id, target);
  };
  const shown = (field: Pick<StudioField, 'showWhen' | 'hidden'>, data: Data) =>
    !field.hidden && (!field.showWhen || evaluateShowRule(field.showWhen, doc, data));
  const placeOf = (place: string[]) => place.join(' › ') || 'Page';

  const walk = (fields: StudioField[], data: Data, base: string, place: string[]): void => {
    for (const field of fields) {
      if (!shown(field, data)) continue;
      if (!field.name) {
        if (field.fields) walk(field.fields, data, base, place);
        for (const tab of field.tabs ?? []) {
          if (tab.showWhen && !evaluateShowRule(tab.showWhen, doc, data)) continue;
          const label = tab.label ?? (tab.name ? humanize(tab.name) : '');
          const inner = label ? [...place, label] : place;
          if (!tab.name) walk(tab.fields, data, base, inner);
          else {
            const value = data[tab.name];
            walk(tab.fields, isRecord(value) ? value : {}, join(base, tab.name), inner);
          }
        }
        continue;
      }
      const path = join(base, field.name);
      const value = data[field.name];
      switch (field.type) {
        case 'group':
          walk(field.fields ?? [], isRecord(value) ? value : {}, path, [
            ...place,
            fieldLabel(field),
          ]);
          break;
        case 'array':
        case 'blocks':
          (Array.isArray(value) ? value : []).forEach((row, index) => {
            if (!isRecord(row)) return;
            const blocks = field.type === 'blocks';
            const rowFields = blocks
              ? (schema.blocks[String(row.blockType)]?.fields ?? [])
              : (field.fields ?? []);
            const label = blocks
              ? `${blockLabel(schema, row.blockType)} ${index + 1}`
              : `${field.labels?.singular ?? fieldLabel(field)} ${index + 1}`;
            walk(rowFields, row, `${path}.${index}`, [...place, label]);
          });
          break;
        case 'richText':
          if (inScope(path) && options.paragraphs) {
            // In reading order: headings, paragraphs and list items as they come.
            const nodes = [
              ...richHeadings(value).map((node) => ({ ...node, item: null, heading: true })),
              ...richParagraphs(value).map((node) => ({ ...node, heading: false })),
            ].sort((a, b) => a.index - b.index || (a.item ?? -1) - (b.item ?? -1));
            for (const node of nodes) {
              add(
                {
                  label: node.heading ? 'Heading' : node.item === null ? 'Paragraph' : 'List item',
                  place: placeOf([...place, fieldLabel(field)]),
                  text: node.text,
                  multiline: !node.heading,
                  heading: node.heading,
                },
                node.heading
                  ? { kind: 'heading', path, index: node.index, before: node.text }
                  : {
                      kind: 'paragraph',
                      path,
                      index: node.index,
                      item: node.item,
                      before: node.text,
                    },
              );
            }
          } else if (inScope(path)) {
            for (const { index, text } of richHeadings(value)) {
              add(
                {
                  label: 'Heading',
                  place: placeOf([...place, fieldLabel(field)]),
                  text,
                  multiline: false,
                  heading: true,
                },
                { kind: 'heading', path, index, before: text },
              );
            }
          }
          // Table cells, as the Table block's cells were text fields before they were rich text.
          if (inScope(path)) {
            for (const cell of richTableCells(value)) {
              add(
                {
                  label: cell.header ? 'Table header cell' : 'Table cell',
                  place: placeOf([
                    ...place,
                    fieldLabel(field),
                    `Row ${cell.row + 1}, column ${cell.column + 1}`,
                  ]),
                  text: cell.text,
                  multiline: false,
                  heading: false,
                },
                {
                  kind: 'cell',
                  path,
                  index: cell.index,
                  row: cell.row,
                  column: cell.column,
                  before: cell.text,
                },
              );
            }
          }
          for (const block of embeddedBlocks(value)) {
            walk(schema.blocks[block.blockType]?.fields ?? [], block.data, `${path}#${block.id}`, [
              ...place,
              blockLabel(schema, block.blockType),
            ]);
          }
          break;
        case 'text':
        case 'textarea': {
          if (!inScope(path) || !assistable(field, path, collection)) break;
          const text = typeof value === 'string' ? value : '';
          const limit = lengthLimitOf(field);
          add(
            {
              label: fieldLabel(field),
              place: placeOf(place),
              text,
              multiline: field.type === 'textarea',
              heading: isHeadingField(field.name),
              ...(limit ? { maxLength: limit.max } : {}),
            },
            {
              kind: 'field',
              path,
              before: text,
              ...(limit?.hard ? { hardMax: limit.max } : {}),
            },
          );
          break;
        }
      }
    }
  };

  walk(schema.pages, doc, '', []);
  return { texts, targets };
}

// ── New sections ─────────────────────────────────────────────────────────────────────────────

/**
 * Where new sections go: after the selected section, else at the end of the last group. A page
 * with sections (`body`, dynamic-pages.md §6) keeps its article sections in its Article body
 * block, or in the body itself (Content Sections in Page sections); the template's
 * `contentSections` are hidden then and not on the site. A page with sections but no Article
 * body takes them in its body: after the selected content block, else after its last one,
 * else at the end.
 */
export type SectionPlace =
  | { kind: 'list'; listPath: string; at: number; after: string | null }
  | { kind: 'new-group'; groupsPath: string }
  | { kind: 'none' };

/** The path of the page's article section groups, or null when it has none to add to. */
export function sectionGroupsPath(doc: Data): string | null {
  const body = Array.isArray(doc.body) ? doc.body : [];
  if (!body.length) return 'contentSections';
  const index = body.findIndex((block) => isRecord(block) && block.blockType === 'articleBody');
  return index < 0 ? null : `body.${index}.groups`;
}

/** The body's own place for new sections, when the selection or the page puts them there. */
function bodyPlace(
  body: unknown[],
  selected: string | null,
  hasGroups: boolean,
): SectionPlace | null {
  const isContent = (index: number) => {
    const block = body[index];
    return isRecord(block) && isContentBlockSlug(block.blockType);
  };
  const picked = selected ? /^body\.(\d+)(?:$|[.#])/.exec(selected) : null;
  if (picked && isContent(Number(picked[1]))) {
    return {
      kind: 'list',
      listPath: 'body',
      at: Number(picked[1]) + 1,
      after: 'the selected section',
    };
  }
  if (hasGroups) return null;
  let last = body.length - 1;
  while (last >= 0 && !isContent(last)) last -= 1;
  if (last < 0 || last === body.length - 1) {
    return { kind: 'list', listPath: 'body', at: body.length, after: null };
  }
  return { kind: 'list', listPath: 'body', at: last + 1, after: 'the last content section' };
}

/**
 * `bodyTakesSections`: whether the page's sections may hold Content Sections (its page type
 * allows them); when not, new sections only go into an Article body.
 */
export function sectionPlaceOf(
  doc: Data,
  selected: string | null,
  bodyTakesSections = true,
): SectionPlace {
  const groupsPath = sectionGroupsPath(doc);
  const body = Array.isArray(doc.body) ? doc.body : [];
  if (body.length && bodyTakesSections) {
    // A selected section inside an Article body goes on below (the groups' rules).
    const inGroups = groupsPath !== null && Boolean(selected?.startsWith(`${groupsPath}.`));
    const place = inGroups ? null : bodyPlace(body, selected, groupsPath !== null);
    if (place) return place;
  }
  if (!groupsPath) return { kind: 'none' };
  const found = getIn(doc, groupsPath);
  const groups = Array.isArray(found) ? found : [];
  const prefix = `${groupsPath}.`;
  const match =
    selected?.startsWith(prefix) &&
    /^(\d+)\.contentSection\.(\d+)(?:$|[.#])/.exec(selected.slice(prefix.length));
  if (match && isRecord(groups[Number(match[1])])) {
    const listPath = `${groupsPath}.${match[1]}.contentSection`;
    return { kind: 'list', listPath, at: Number(match[2]) + 1, after: 'the selected section' };
  }
  const last = groups.length - 1;
  if (last < 0 || !isRecord(groups[last])) return { kind: 'new-group', groupsPath };
  const rows = (groups[last] as Data).contentSection;
  return {
    kind: 'list',
    listPath: `${groupsPath}.${last}.contentSection`,
    at: Array.isArray(rows) ? rows.length : 0,
    after: null,
  };
}

// ── The server's side ────────────────────────────────────────────────────────────────────────

/** The request as the browser sent it, checked before any provider sees it. */
export function checkEdit(input: unknown): Checked<AiPageEditRequest> {
  if (!isRecord(input) || !isRecord(input.page) || !Array.isArray(input.texts)) {
    return { ok: false, message: 'Bad request.' };
  }
  const instruction = prose(input.instruction, INSTRUCTION_MAX);
  if (instruction.length < 2) return { ok: false, message: 'Say what AI should do.' };
  if (input.texts.length > MAX_TEXTS) return { ok: false, message: 'Bad request.' };
  const conversation = checkConversation(input.conversation);
  if (!conversation) return { ok: false, message: 'Bad request.' };
  const texts: AiEditText[] = [];
  const ids = new Set<string>();
  for (const raw of input.texts) {
    if (!isRecord(raw)) return { ok: false, message: 'Bad request.' };
    const id = typeof raw.id === 'string' && /^t\d{1,4}$/.test(raw.id) ? raw.id : '';
    if (!id || ids.has(id)) return { ok: false, message: 'Bad request.' };
    ids.add(id);
    const multiline = raw.multiline === true;
    const maxLength =
      typeof raw.maxLength === 'number' && Number.isSafeInteger(raw.maxLength) && raw.maxLength > 0
        ? raw.maxLength
        : undefined;
    texts.push({
      id,
      label: str(raw.label, SHORT_MAX),
      place: str(raw.place, SHORT_MAX),
      text: multiline ? prose(raw.text, TEXT_MAX) : str(raw.text, TEXT_MAX),
      multiline,
      heading: raw.heading === true,
      ...(maxLength ? { maxLength } : {}),
    });
  }
  return {
    ok: true,
    value: {
      instruction,
      scope: str(input.scope, SHORT_MAX) || 'Whole page',
      page: {
        name: str(input.page.name, SHORT_MAX),
        type: str(input.page.type, SHORT_MAX),
        heading: str(input.page.heading, SHORT_MAX),
        description: str(input.page.description, LONG_MAX),
      },
      texts,
      canAddSections: input.canAddSections === true,
      ...(conversation.length ? { conversation } : {}),
    },
  };
}

/** The conversation as sent: at most the allowed rounds, each message trimmed. */
function checkConversation(input: unknown): AiTurn[] | null {
  if (input === undefined || input === null) return [];
  if (!Array.isArray(input) || input.length > AI_QUESTION_ROUNDS * 2) return null;
  const turns: AiTurn[] = [];
  for (const raw of input) {
    if (!isRecord(raw) || (raw.from !== 'ai' && raw.from !== 'editor')) return null;
    const text = prose(raw.text, INSTRUCTION_MAX);
    if (!text) return null;
    turns.push({ from: raw.from, text });
  }
  return turns;
}

const strings = (value: unknown, count: number, max: number) =>
  Array.isArray(value)
    ? value
        .map((item) => str(item, max))
        .filter(Boolean)
        .slice(0, count)
    : [];

/** A section's written content, cut to sizes a page can hold; null when it says nothing. */
export function sectionContentOf(kind: AiSectionKind, raw: unknown): SectionContent | null {
  if (!isRecord(raw)) return null;
  const content: SectionContent = {
    paragraphs: strings(raw.paragraphs, PARAGRAPHS_MAX, PARAGRAPH_MAX),
  };
  if (kind === 'faq' && Array.isArray(raw.faq)) {
    content.faq = raw.faq
      .filter(isRecord)
      .map((item) => ({
        question: str(item.question, SHORT_MAX),
        answer: str(item.answer, PARAGRAPH_MAX),
      }))
      .filter((item) => item.question && item.answer)
      .slice(0, 20);
  }
  if (kind === 'table' && isRecord(raw.table)) {
    const header = strings(raw.table.header, 10, SHORT_MAX);
    const rows = Array.isArray(raw.table.rows)
      ? raw.table.rows
          .filter(Array.isArray)
          .map((row) => header.map((_, index) => str((row as unknown[])[index], SHORT_MAX)))
          .slice(0, 50)
      : [];
    if (header.length && rows.length) {
      content.table = { title: str(raw.table.title, SHORT_MAX), header, rows };
    }
  }
  if (kind === 'quickFacts' && isRecord(raw.quickFacts)) {
    const items = strings(raw.quickFacts.items, 20, LONG_MAX);
    if (items.length) content.quickFacts = { title: str(raw.quickFacts.title, SHORT_MAX), items };
  }
  if (kind === 'cta' && isRecord(raw.cta)) {
    const heading = str(raw.cta.heading, SHORT_MAX);
    if (heading) content.cta = { heading, subheading: str(raw.cta.subheading, LONG_MAX) };
  }
  if (kind === 'cards' && Array.isArray(raw.cards)) {
    const cards = raw.cards
      .filter(isRecord)
      .map((card) => ({
        title: str(card.title, SHORT_MAX),
        text: str(card.text, PARAGRAPH_MAX),
        icon: str(card.icon, SHORT_MAX),
      }))
      .filter((card) => card.title || card.text)
      .slice(0, 12);
    if (cards.length) content.cards = cards;
  }
  if (kind === 'accordion' && Array.isArray(raw.accordion)) {
    const items = raw.accordion
      .filter(isRecord)
      .map((item) => ({ title: str(item.title, SHORT_MAX), text: str(item.text, PARAGRAPH_MAX) }))
      .filter((item) => item.title && item.text)
      .slice(0, 20);
    if (items.length) content.accordion = items;
  }
  if (kind === 'barChart' && isRecord(raw.barChart) && Array.isArray(raw.barChart.bars)) {
    const bars = raw.barChart.bars
      .filter(isRecord)
      .map((bar) => ({ label: str(bar.label, SHORT_MAX), value: str(bar.value, 40) }))
      .filter((bar) => bar.label && barNumber(bar.value) !== null)
      .slice(0, 20);
    if (bars.length) {
      content.barChart = {
        title: str(raw.barChart.title, SHORT_MAX),
        bars,
        footnote: str(raw.barChart.footnote, PARAGRAPH_MAX),
      };
    }
  }
  const said =
    content.cards?.length ||
    content.accordion?.length ||
    content.barChart ||
    content.paragraphs.length ||
    content.faq?.length ||
    content.table ||
    content.quickFacts ||
    content.cta;
  return said ? content : null;
}

/**
 * The provider's answer, kept to what was asked: text changes only for ids that were sent, new
 * and different text, each id once; sections only where they can be added; at most 30.
 */
export function tidyEdit(
  answer: unknown,
  request: AiPageEditRequest,
): { changes: AiPageEditChange[]; dropped: number; note?: string; questions?: string[] } {
  // Questions come instead of changes, while question rounds are left (step 2).
  const rounds = (request.conversation ?? []).filter((turn) => turn.from === 'ai').length;
  const questions =
    rounds < AI_QUESTION_ROUNDS && isRecord(answer) && Array.isArray(answer.questions)
      ? [
          ...new Set(answer.questions.map((question) => str(question, LONG_MAX)).filter(Boolean)),
        ].slice(0, AI_QUESTIONS_MAX)
      : [];
  if (questions.length) return { changes: [], dropped: 0, questions };
  const sent = new Map(request.texts.map((text) => [text.id, text]));
  const changes: AiPageEditChange[] = [];
  const seen = new Set<string>();
  let dropped = 0;
  const raw = isRecord(answer) && Array.isArray(answer.changes) ? answer.changes : [];
  for (const change of raw) {
    if (changes.length === MAX_CHANGES) {
      dropped += 1;
      continue;
    }
    if (isRecord(change) && change.kind === 'text') {
      const target = typeof change.id === 'string' ? sent.get(change.id) : undefined;
      const text = target
        ? target.multiline
          ? prose(change.text, TEXT_MAX)
          : str(change.text, TEXT_MAX)
        : '';
      if (!target || !text || text === target.text.trim() || seen.has(target.id)) {
        dropped += 1;
        continue;
      }
      seen.add(target.id);
      changes.push({ kind: 'text', id: target.id, text });
      continue;
    }
    if (isRecord(change) && change.kind === 'section' && request.canAddSections) {
      const section = isRecord(change.section) ? change.section : {};
      const kind = (AI_SECTION_KINDS as readonly string[]).includes(String(section.kind))
        ? (section.kind as AiSectionKind)
        : 'text';
      const heading = str(String(section.heading ?? '').replace(FORMAT_MARKER, ' '), SHORT_MAX);
      const content = sectionContentOf(kind, change.content);
      if (heading && content) {
        changes.push({ kind: 'section', section: { kind, heading }, content });
        continue;
      }
    }
    dropped += 1;
  }
  const note = isRecord(answer) ? sentences(answer.note, NOTE_MAX) : '';
  return { changes, dropped, ...(note ? { note } : {}) };
}
