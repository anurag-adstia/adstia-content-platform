import { $generateNodesFromDOM } from '@lexical/html';
import { $getRoot, type LexicalEditor } from 'lexical';

import { newId } from '@/studio/lib/lists';

import { headlessEditor } from './serialize';
import { registerSiteFormats } from './siteFormats';
import { $insertImported, $nodesFromFile } from './transfer';

/**
 * Paste a whole document (studio-admin.md §30): a Google Doc, a Word page or a .docx file made
 * into Content Sections, one per H2. The text goes through what any paste goes through (the
 * link checks, the site's formats; headings keep their level); this adds what a whole document
 * needs: its title, Word's lists, its images, and the split into sections.
 */

type Data = Record<string, unknown>;

export interface DocumentImage {
  /** Its place in the text, until it is uploaded (see withImages). */
  key: number;
  /** A data: or https: address the browser reads it from. */
  src: string;
  alt: string;
  /** The section it is in (index into `sections`). */
  section: number;
}

export interface ImportedSection {
  /** Its H2's words; null for the text before the first H2. */
  heading: string | null;
  /** The section's text, as a rich-text value. */
  content: Data;
}

export interface ImportedDocument {
  /** The document's title (its one H1), or null. */
  title: string | null;
  sections: ImportedSection[];
  images: DocumentImage[];
  /** Images the browser cannot read (Word's own files when pasted): left out. */
  lostImages: number;
  tables: number;
  /** Each FAQ section made an FAQ block: its number of questions. */
  faqs: number[];
}

/** Where an image stands in the text until it is uploaded: alone in a paragraph. */
const IMAGE_MARK = (key: number) => `⁠doc-image:${key}⁠`;
const IMAGE_MARK_RE = /^⁠doc-image:(\d+)⁠$/;

/**
 * Word's lists, pasted from Word: paragraphs styled `mso-list: l0 level2 …`, each starting with
 * its bullet or number as text. Made into real lists (bullets or numbers by that marker).
 */
export function wordLists(body: HTMLElement) {
  const doc = body.ownerDocument;
  // "l0 level2": the list (l0) and the item's depth (2).
  const listOf = (element: Element) =>
    /mso-list:\s*(l\d+)\s+level(\d+)/i.exec(element.getAttribute('style') ?? '');
  const levelOf = (element: Element) => Number(listOf(element)?.[2] ?? 0);
  for (const first of Array.from(body.querySelectorAll('p'))) {
    if (!first.isConnected || !levelOf(first)) continue;
    // The run of paragraphs of the same list that this one starts.
    const id = listOf(first)![1];
    const run: HTMLElement[] = [];
    for (let node: Element | null = first; node && listOf(node)?.[1] === id;) {
      run.push(node as HTMLElement);
      node = node.nextElementSibling;
    }
    const stack: { level: number; list: HTMLElement }[] = [];
    const top = doc.createElement('div');
    for (const paragraph of run) {
      const level = levelOf(paragraph);
      const marker = paragraph.querySelector(
        '[style*="mso-list:Ignore"], [style*="mso-list: Ignore"]',
      );
      const ordered = /^\s*[\da-z]{1,4}[.)]/i.test(marker?.textContent ?? '');
      marker?.remove();
      while (stack.length && stack.at(-1)!.level > level) stack.pop();
      if (!stack.length || stack.at(-1)!.level < level) {
        const list = doc.createElement(ordered ? 'ol' : 'ul');
        const parentItem = stack.at(-1)?.list.lastElementChild;
        (parentItem ?? top).appendChild(list);
        stack.push({ level, list });
      }
      const item = doc.createElement('li');
      while (paragraph.firstChild) item.appendChild(paragraph.firstChild);
      stack.at(-1)!.list.appendChild(item);
    }
    first.before(...Array.from(top.childNodes));
    for (const paragraph of run) paragraph.remove();
  }
}

/**
 * How a .docx file's styles become HTML (mammoth's style map): its Title is marked as the title
 * (mammoth would make it a paragraph); Heading 1, 2… become h1, h2… as mammoth does anyway.
 */
export const WORD_STYLE_MAP = [
  "p[style-name='Title'] => p.doc-title:fresh",
  "p[style-name='Subtitle'] => p:fresh",
];

const wordsOf = (element: Element) => element.textContent?.replace(/\s+/g, ' ').trim() || null;

/**
 * The title and heading levels. A Word file's Title, else a document's one H1, is its title:
 * taken out. When the H1s are the document's sections (several of them, or under a Title, as
 * Word's Heading 1 mostly is), every heading goes one level down: the page has its own H1 (the
 * Hero), and the table of contents lists sections by their H2. Otherwise headings keep their
 * level, as in any paste.
 */
export function takeTitle(body: HTMLElement): string | null {
  const marked = body.querySelector('.doc-title');
  const ones = Array.from(body.querySelectorAll('h1'));
  let title: string | null = null;
  if (marked) {
    title = wordsOf(marked);
    marked.remove();
  } else if (ones.length === 1) {
    title = wordsOf(ones[0]!);
    ones[0]!.remove();
    return title;
  }
  if (ones.length > (marked ? 0 : 1)) {
    for (const heading of Array.from(body.querySelectorAll('h1, h2, h3, h4, h5'))) {
      const level = Math.min(6, Number(heading.tagName.slice(1)) + 1);
      const lower = body.ownerDocument.createElement(`h${level}`);
      for (const { name, value } of Array.from(heading.attributes)) lower.setAttribute(name, value);
      while (heading.firstChild) lower.appendChild(heading.firstChild);
      heading.replaceWith(lower);
    }
  }
  return title;
}

/**
 * Images: each goes on its own line after the block it is in (text has no images inside a line;
 * one in a table or list goes after it), as a mark that becomes the uploaded file. Ones the
 * browser cannot read (Word's own files, when pasted) are dropped and counted.
 */
export function takeImages(body: HTMLElement): {
  images: Omit<DocumentImage, 'section'>[];
  lost: number;
} {
  const images: Omit<DocumentImage, 'section'>[] = [];
  let lost = 0;
  // The last mark put after each block: several images of one block keep their order.
  const lastAfter = new Map<Element, Element>();
  for (const image of Array.from(body.querySelectorAll('img'))) {
    const src = image.getAttribute('src')?.trim() ?? '';
    if (!/^data:image\//i.test(src) && !/^https:\/\//i.test(src)) {
      lost += 1;
      image.remove();
      continue;
    }
    const key = images.length;
    images.push({ key, src, alt: (image.getAttribute('alt') ?? '').trim() });
    const mark = body.ownerDocument.createElement('p');
    mark.textContent = IMAGE_MARK(key);
    let anchor: Element | null = null;
    for (let node = image.parentElement; node && node !== body; node = node.parentElement) {
      if (/^(TABLE|UL|OL)$/.test(node.tagName)) anchor = node;
    }
    anchor ??= image.closest('p, h1, h2, h3, h4, h5, h6, blockquote, pre');
    if (!anchor || !body.contains(anchor)) {
      image.replaceWith(mark);
      continue;
    }
    (lastAfter.get(anchor) ?? anchor).after(mark);
    lastAfter.set(anchor, mark);
    image.remove();
  }
  return { images, lost };
}

/** An editor that reads HTML as any paste does (the site's formats; headings keep their level). */
function documentEditor(): { editor: LexicalEditor; done: () => void } {
  const editor = headlessEditor();
  const done = registerSiteFormats(editor);
  return { editor, done };
}

/** Paragraphs with nothing in them (a document's blank lines). */
const isBlank = (node: Data) =>
  node.type === 'paragraph' &&
  ((node.children as Data[] | undefined) ?? []).every(
    (child) => child.type === 'linebreak' || (child.type === 'text' && !String(child.text).trim()),
  );

const textOf = (node: Data): string =>
  typeof node.text === 'string'
    ? node.text
    : ((node.children as Data[] | undefined) ?? []).map(textOf).join('');

const isSectionHeading = (node: Data) => node.type === 'heading' && node.tag === 'h2';

/** A table without a header gets its first row as the header (as documents mostly mean). */
function withHeaderRow(table: Data): Data {
  const rows = (table.children as Data[] | undefined) ?? [];
  const cells = rows.flatMap((row) => (row.children as Data[] | undefined) ?? []);
  if (!rows.length || cells.some((cell) => Number(cell.headerState) > 0)) return table;
  const [first, ...rest] = rows;
  const header = {
    ...first,
    children: ((first!.children as Data[] | undefined) ?? []).map((cell) => ({
      ...cell,
      headerState: 1,
    })),
  };
  return { ...table, children: [header, ...rest] };
}

const rootOf = (children: Data[]): Data => ({
  root: { type: 'root', format: '', indent: 0, version: 1, direction: null, children },
});

/**
 * A text's top-level blocks cut before each H2: the text before the first one (if any) and one
 * part per H2. What both the document import and Split into sections use.
 */
export function splitAtHeadings(children: Data[]): { heading: string | null; children: Data[] }[] {
  const parts: { heading: string | null; children: Data[] }[] = [];
  for (const node of children) {
    if (isSectionHeading(node)) parts.push({ heading: textOf(node).trim(), children: [node] });
    else if (parts.length) parts.at(-1)!.children.push(node);
    else parts.push({ heading: null, children: [node] });
  }
  return parts.filter(
    (part) => part.heading !== null || part.children.some((node) => !isBlank(node)),
  );
}

// ── FAQ ──────────────────────────────────────────────────────────────────────────────────────

/** An FAQ section's H2: "FAQ", "FAQs", "Frequently asked questions (about …)". */
export const FAQ_TITLE = /^\s*(faqs?\b|frequently asked questions\b|common questions\b)/i;
/** What an answer may hold: what the FAQ block's answer text takes. */
const ANSWER_TYPES = new Set(['paragraph', 'list', 'quote']);

/** Every bit of text in the node is bold (a question written as a bold line). */
const allBold = (node: Data): boolean => {
  const texts: Data[] = [];
  const walk = (each: Data) => {
    if (each.type === 'text') {
      if (String(each.text).trim()) texts.push(each);
    } else ((each.children as Data[] | undefined) ?? []).forEach(walk);
  };
  walk(node);
  return texts.length > 0 && texts.every((text) => (Number(text.format) & 1) === 1);
};

/** A question: an H3 (or H4), or a bold line ending in "?". */
const isQuestion = (node: Data) =>
  (node.type === 'heading' && (node.tag === 'h3' || node.tag === 'h4')) ||
  (node.type === 'paragraph' && textOf(node).trim().endsWith('?') && allBold(node));

/** Holds a block, a file or an image still to upload: not for an FAQ answer. */
const holdsMore = (node: Data): boolean =>
  node.type === 'block' ||
  node.type === 'inlineBlock' ||
  node.type === 'upload' ||
  imageKeyOf(node) !== null ||
  ((node.children as Data[] | undefined) ?? []).some(holdsMore);

/**
 * An FAQ section made an FAQ block (studio-admin.md §31): its H2 ("FAQ", "Frequently asked
 * questions"…), any intro, then questions (H3s, or bold lines ending in "?"), each followed by
 * its answer. The H2 and intro stay; the questions and answers become one FAQ block, whose
 * questions the site shows as H3s. Null when the text is not such a section: at least two
 * questions, each with an answer of paragraphs, lists or quotes, and nothing else after the first.
 */
export function faqOf(children: Data[]): { children: Data[]; questions: number } | null {
  const [heading, ...rest] = children;
  if (!heading || !isSectionHeading(heading) || !FAQ_TITLE.test(textOf(heading))) return null;
  const first = rest.findIndex(isQuestion);
  if (first === -1) return null;
  const items: { question: string; answer: Data[] }[] = [];
  for (const node of rest.slice(first)) {
    if (isQuestion(node)) {
      items.push({ question: textOf(node).replace(/\s+/g, ' ').trim(), answer: [] });
    } else if (ANSWER_TYPES.has(String(node.type)) && !holdsMore(node)) {
      // Empty lines between questions are left out.
      if (!isBlank(node)) items.at(-1)!.answer.push(node);
    } else return null;
  }
  if (items.length < 2 || items.some((item) => !item.question || !item.answer.length)) return null;
  const faq = {
    type: 'block',
    format: '',
    version: 2,
    fields: {
      id: newId(),
      blockName: '',
      blockType: 'faq',
      faqItem: items.map((item) => ({
        id: newId(),
        question: item.question,
        answer: rootOf(item.answer),
      })),
    },
  };
  return { children: [heading, ...rest.slice(0, first), faq], questions: items.length };
}

/** A rich-text value with its FAQ section made an FAQ block (see faqOf), or null. */
export function faqValue(value: unknown): { value: Data; questions: number } | null {
  const root = (value as { root?: Data } | null)?.root;
  const made = faqOf((root?.children as Data[] | undefined) ?? []);
  return made && root
    ? {
        value: { ...(value as Data), root: { ...root, children: made.children } },
        questions: made.questions,
      }
    : null;
}

/** How many top-level H2s a rich-text value has. */
export function sectionHeadingCount(value: unknown): number {
  const children = (value as { root?: { children?: Data[] } } | null)?.root?.children ?? [];
  return children.filter(isSectionHeading).length;
}

/** A rich-text value cut into one value per H2 (see splitAtHeadings). */
export function splitValue(value: Data): Data[] {
  const children = ((value.root as Data | undefined)?.children as Data[] | undefined) ?? [];
  return splitAtHeadings(children).map((part) => rootOf(part.children));
}

/**
 * A document (HTML from the clipboard or a .docx file, else plain text read as Markdown) as
 * Content Sections. Runs in the browser (it needs the DOM).
 */
export function importDocument(input: {
  html?: string | null;
  text?: string | null;
}): ImportedDocument {
  const { editor, done } = documentEditor();
  let title: string | null = null;
  let images: Omit<DocumentImage, 'section'>[] = [];
  let lost = 0;
  try {
    editor.update(
      () => {
        const root = $getRoot();
        root.clear();
        if (input.html?.trim()) {
          const dom = new DOMParser().parseFromString(input.html, 'text/html');
          wordLists(dom.body);
          title = takeTitle(dom.body);
          ({ images, lost } = takeImages(dom.body));
          $insertImported($generateNodesFromDOM(editor, dom));
        } else if (input.text?.trim()) {
          $insertImported($nodesFromFile(input.text, 'markdown', editor));
        }
      },
      { discrete: true },
    );
  } finally {
    done();
  }
  const children = (
    (editor.getEditorState().toJSON().root.children as unknown as Data[] | undefined) ?? []
  )
    .filter((node) => !isBlank(node))
    .map((node) => (node.type === 'table' ? withHeaderRow(node) : node));
  const faqs: number[] = [];
  const parts = splitAtHeadings(children).map((part) => {
    const made = faqOf(part.children);
    if (!made) return part;
    faqs.push(made.questions);
    return { ...part, children: made.children };
  });
  const sectionOfImage = new Map<number, number>();
  parts.forEach((part, index) => {
    for (const node of part.children) {
      const key = imageKeyOf(node);
      if (key !== null) sectionOfImage.set(key, index);
    }
  });
  return {
    title,
    sections: parts.map((part) => ({ heading: part.heading, content: rootOf(part.children) })),
    images: images
      .filter((image) => sectionOfImage.has(image.key))
      .map((image) => ({ ...image, section: sectionOfImage.get(image.key)! })),
    lostImages: lost,
    tables: children.filter((node) => node.type === 'table').length,
    faqs,
  };
}

/** The image a paragraph stands for (its mark), or null. */
function imageKeyOf(node: Data): number | null {
  if (node.type !== 'paragraph') return null;
  const match = IMAGE_MARK_RE.exec(textOf(node));
  return match ? Number(match[1]) : null;
}

/**
 * The text with each image's mark made the uploaded file (`uploaded`: key → media id); marks of
 * images not uploaded are taken out.
 */
export function withImages(content: Data, uploaded: ReadonlyMap<number, number | string>): Data {
  const root = content.root as Data;
  const children: Data[] = [];
  for (const node of (root.children as Data[] | undefined) ?? []) {
    const key = imageKeyOf(node);
    if (key === null) children.push(node);
    else if (uploaded.has(key)) {
      children.push({
        type: 'upload',
        version: 3,
        format: '',
        id: newId(),
        fields: null,
        relationTo: 'media',
        value: uploaded.get(key)!,
      });
    }
  }
  return { ...content, root: { ...root, children } };
}
