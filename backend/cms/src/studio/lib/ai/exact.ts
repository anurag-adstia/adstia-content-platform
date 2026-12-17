/**
 * "Build from the file, word for word" in the AI tab (studio-ai-attachments.md §5): the AI only
 * lays an attached file's text out as sections. The CMS then checks every piece of the answer
 * against the file, and measures how much of the file the answer holds, since models reword
 * and drop text even when told not to.
 */
import type { DocumentChunk } from '../../../lib/documentText';
import { FORMAT_MARKER, type AiEditText, type AiPageEditChange } from './types';

/** One request's share of the file: about 5 pages of text. */
export const EXACT_PART_CHARS = 12_000;
/** The most requests one word-for-word layout may take. */
export const EXACT_MAX_PARTS = 5;

/** Text as compared: the same words, whatever the spacing, quotes, dashes or line wrapping. */
export function normalized(text: string, keepHyphens = false): string {
  return text
    .normalize('NFKC')
    .replace(/­/g, '')
    .replace(/[‘’‚′]/g, "'")
    .replace(/[“”„″]/g, '"')
    .replace(/[‐-―−]/g, '-')
    .replace(/…/g, '...')
    .replace(/(\w)-\s*\n\s*(\w)/g, keepHyphens ? '$1-$2' : '$1$2')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * A marker the AI puts before a list item ("- ", "1. ") or a sub-heading ("### "): the file
 * shows these as a bullet, a number or a heading label ("H3:").
 */
const MARKER = /^(?:[•·▪◦*-]|\d{1,2}[.)]|#{2,4})\s+/;

/** Every piece of text in a proposed change, as the editor would see it. */
export function piecesOf(change: AiPageEditChange): string[] {
  if (change.kind === 'text') return change.text.trim() ? [change.text] : [];
  const { content, section } = change;
  return [
    section.heading,
    ...content.paragraphs,
    ...(content.faq ?? []).flatMap((item) => [item.question, item.answer]),
    ...(content.table
      ? [content.table.title, ...content.table.header, ...content.table.rows.flat()]
      : []),
    ...(content.quickFacts ? [content.quickFacts.title, ...content.quickFacts.items] : []),
    ...(content.cta ? [content.cta.heading, content.cta.subheading] : []),
    ...(content.cards ?? []).flatMap((card) => [card.title, card.text, card.icon]),
    ...(content.accordion ?? []).flatMap((item) => [item.title, item.text]),
    ...(content.barChart
      ? [
          content.barChart.title,
          ...content.barChart.bars.flatMap((bar) => [bar.label, bar.value]),
          content.barChart.footnote,
        ]
      : []),
  ].filter((piece) => piece.trim());
}

/**
 * The file's lines that are content: without labels that only describe its layout ("H2:"
 * before a heading, "[CARDS]" after one) and without the format key that explains them.
 */
export function contentLines(fileText: string): string[] {
  const lines: string[] = [];
  let inKey = false;
  for (const raw of fileText.split('\n')) {
    if (/^\s*Format key\s*:/i.test(raw)) inKey = true;
    if (inKey) {
      if (/\.\s*$/.test(raw)) inKey = false;
      continue;
    }
    const line = raw
      .replace(/^\s*H[1-6]\s*:\s*/, '')
      .replace(FORMAT_MARKER, ' ')
      .trim();
    if (line) lines.push(line);
  }
  return lines;
}

/**
 * Whether a piece is in the file: whole, else sentence by sentence in order (with text between).
 * A word cut by a hyphen at a line end may be one word ("con-viction") or a hyphenated one
 * ("add-on"): both readings are tried.
 */
function found(files: string[], piece: string): boolean {
  return files.some((file) => foundIn(file, piece));
}

function foundIn(file: string, piece: string): boolean {
  const plain = normalized(piece);
  const bare = plain.replace(MARKER, '');
  if (file.includes(plain) || file.includes(bare)) return true;
  const sentences = bare.split(/(?<=[.!?;:])\s+/).filter(Boolean);
  if (sentences.length < 2) return false;
  let from = 0;
  for (const sentence of sentences) {
    const at = file.indexOf(sentence, from);
    if (at < 0) return false;
    from = at + sentence.length;
  }
  return true;
}

/**
 * A file line is on the page when the proposal holds it, maybe without a label of up to three
 * words in front ("Title tag …", "Graph title: …") or a few words after it.
 */
function lineUsed(line: string, page: string): boolean {
  const words = normalized(line).replace(MARKER, '').split(' ');
  for (let cut = 0; cut <= Math.min(3, words.length - 1); cut++) {
    if (page.includes(words.slice(cut).join(' '))) return true;
    if (cut && page.includes(words.slice(0, -cut).join(' '))) return true;
  }
  return false;
}

export interface ExactCheck {
  /** Per change (same order): the pieces not found in the file. */
  missing: string[][];
  matched: number;
  total: number;
  /** How much of the file's content (its letters) the proposal holds, 0–1. */
  coverage: number;
  /** The file's lines (three words or more) that are nowhere in the proposal, in file order. */
  unused: string[];
}

/** Checks each proposed piece against the file's text, and what of the file is left out. */
export function checkExact(changes: AiPageEditChange[], fileText: string): ExactCheck {
  const lines = contentLines(fileText);
  const files = [normalized(lines.join('\n')), normalized(lines.join('\n'), true)];
  let matched = 0;
  let total = 0;
  const pieces: string[] = [];
  const missing = changes.map((change) => {
    const notFound: string[] = [];
    for (const piece of piecesOf(change)) {
      total += 1;
      pieces.push(normalized(piece).replace(MARKER, ''));
      if (found(files, piece)) matched += 1;
      else notFound.push(piece);
    }
    return notFound;
  });
  const page = pieces.join(' ');
  let letters = 0;
  let used = 0;
  const unused: string[] = [];
  for (const line of lines) {
    const size = line.replace(/\s/g, '').length;
    letters += size;
    if (lineUsed(line, page)) used += size;
    else if (line.split(/\s+/).length >= 3) unused.push(line);
  }
  return { missing, matched, total, coverage: letters ? used / letters : 0, unused };
}

/**
 * The page texts a file may set word for word: its SEO title and description, and the hero's
 * heading and subheading (a brief's page setup and H1).
 */
export function pageSettingTexts(texts: AiEditText[]): AiEditText[] {
  return texts.filter(
    (text) =>
      (text.place === 'SEO' && /^meta (title|description)$/i.test(text.label)) ||
      (/(^|› )Hero$/.test(text.place) && /^(heading|subheading)$/i.test(text.label)),
  );
}

/** The pages an instruction names ("pages 2–4", "page 3", "pages 1 to 10"), or null for all. */
export function pagesIn(instruction: string): Set<number> | null {
  const pages = new Set<number>();
  for (const match of instruction.matchAll(
    /\bpages?\s+(\d{1,4})(?:\s*(?:-|–|—|to)\s*(\d{1,4}))?/gi,
  )) {
    const from = Number(match[1]);
    const to = match[2] ? Number(match[2]) : from;
    for (let page = Math.min(from, to); page <= Math.max(from, to) && pages.size < 2000; page++) {
      pages.add(page);
    }
  }
  return pages.size ? pages : null;
}

export interface ExactPart {
  text: string;
  from: number;
  to: number;
}

/** The file's text (the named pages only) in parts of about `size` characters, in order. */
export function exactParts(
  chunks: DocumentChunk[],
  pages: Set<number> | null,
  size = EXACT_PART_CHARS,
): ExactPart[] {
  const parts: ExactPart[] = [];
  let current: ExactPart | null = null;
  for (const chunk of chunks) {
    if (pages && !pages.has(chunk.page)) continue;
    if (current && current.text.length + chunk.text.length + 2 > size) {
      parts.push(current);
      current = null;
    }
    current = current
      ? { text: `${current.text}\n\n${chunk.text}`, from: current.from, to: chunk.page }
      : { text: chunk.text, from: chunk.page, to: chunk.page };
  }
  if (current) parts.push(current);
  return parts;
}

/** How many requests a file of `characters` takes, for the tab to say before asking. */
export const exactRequests = (characters: number): number =>
  Math.max(1, Math.ceil(characters / EXACT_PART_CHARS));
