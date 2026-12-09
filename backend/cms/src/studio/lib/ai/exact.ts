/**
 * "Build from the file, word for word" in the AI tab (studio-ai-attachments.md §5): the AI only
 * lays an attached file's text out as sections. The CMS then checks every piece of the answer
 * against the file, and measures how much of the file the answer holds, since models reword
 * and drop text even when told not to.
 */
import type { DocumentChunk } from '../../../lib/documentText';
import type { AiPageEditChange } from './types';

/** One request's share of the file: about 5 pages of text. */
export const EXACT_PART_CHARS = 12_000;
/** The most requests one word-for-word layout may take. */
export const EXACT_MAX_PARTS = 5;

type SectionChange = Extract<AiPageEditChange, { kind: 'section' }>;

/** Text as compared: the same words, whatever the spacing, quotes, dashes or line wrapping. */
export function normalized(text: string): string {
  return text
    .normalize('NFKC')
    .replace(/­/g, '')
    .replace(/[‘’‚′]/g, "'")
    .replace(/[“”„″]/g, '"')
    .replace(/[‐-―−]/g, '-')
    .replace(/…/g, '...')
    .replace(/(\w)-\s*\n\s*(\w)/g, '$1$2')
    .replace(/\s+/g, ' ')
    .trim();
}

/** A list marker the AI may put before an item the file lists with a bullet or number. */
const MARKER = /^(?:[•·▪◦*-]|\d{1,2}[.)])\s+/;

/** Every piece of text in a proposed section, as the editor would see it. */
export function piecesOf(change: SectionChange): string[] {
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
  ].filter((piece) => piece.trim());
}

export interface ExactCheck {
  /** Per change (same order): the pieces not found in the file. */
  missing: string[][];
  matched: number;
  total: number;
  /** How much of the file's text the matched pieces hold, 0–1. */
  coverage: number;
}

/** Checks each proposed piece against the file's text, and how much of the file is used. */
export function checkExact(changes: AiPageEditChange[], fileText: string): ExactCheck {
  const file = normalized(fileText);
  const covered = new Uint8Array(file.length);
  let matched = 0;
  let total = 0;
  const missing = changes.map((change) => {
    if (change.kind !== 'section') return [];
    const notFound: string[] = [];
    for (const piece of piecesOf(change)) {
      total += 1;
      const plain = normalized(piece);
      const bare = plain.replace(MARKER, '');
      let at = file.indexOf(plain);
      let length = plain.length;
      if (at < 0 && bare !== plain) {
        at = file.indexOf(bare);
        length = bare.length;
      }
      if (at < 0) {
        notFound.push(piece);
        continue;
      }
      matched += 1;
      covered.fill(1, at, at + length);
    }
    return notFound;
  });
  let letters = 0;
  let used = 0;
  for (let index = 0; index < file.length; index++) {
    if (file[index] === ' ') continue;
    letters += 1;
    used += covered[index]!;
  }
  return { missing, matched, total, coverage: letters ? used / letters : 0 };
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
