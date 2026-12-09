/**
 * Reference documents for the studio's AI (studio-ai-knowledge.md §3.3): the text of an
 * uploaded PDF, text or Markdown file, split into chunks of about 2,000 characters on paragraph
 * boundaries, each with the page it starts on. Scanned PDFs (images only) have no text: OCR is
 * not part of this work.
 */

export interface DocumentChunk {
  /** 1-based page the chunk is on (1 for text files). */
  page: number;
  text: string;
}

export interface ExtractedDocument {
  status: 'ready' | 'no-text';
  pages: number;
  characters: number;
  chunks: DocumentChunk[];
}

export const DOCUMENT_TYPES = ['application/pdf', 'text/plain', 'text/markdown'] as const;
export const MAX_DOCUMENT_BYTES = 20 * 1024 * 1024;
const CHUNK_CHARS = 2000;
/** Less than this much text in the whole file: treated as a scanned document. */
const MIN_TEXT = 50;

/** Each page's text, tidied: spaces collapsed, blank lines kept as paragraph breaks. */
const tidy = (text: string) =>
  text
    .replace(/\r\n?/g, '\n')
    .replace(/[ \t\f\v]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

/** Pages' text in chunks of at most `size` characters, split between paragraphs where it can. */
export function chunkPages(pages: string[], size = CHUNK_CHARS): DocumentChunk[] {
  const chunks: DocumentChunk[] = [];
  pages.forEach((raw, index) => {
    const page = index + 1;
    let current = '';
    const flush = () => {
      if (current.trim()) chunks.push({ page, text: current.trim() });
      current = '';
    };
    for (const paragraph of tidy(raw).split(/\n\n|\n/)) {
      if (!paragraph.trim()) continue;
      if (current && current.length + paragraph.length + 1 > size) flush();
      if (paragraph.length > size) {
        // One very long paragraph: cut it between sentences, else hard.
        let rest = paragraph;
        while (rest.length > size) {
          const window = rest.slice(0, size);
          const end = Math.max(window.lastIndexOf('. '), window.lastIndexOf('? '));
          const cut = end > size * 0.5 ? end + 1 : size;
          current = rest.slice(0, cut);
          flush();
          rest = rest.slice(cut).trimStart();
        }
        current = rest;
        continue;
      }
      current = current ? `${current}\n${paragraph}` : paragraph;
    }
    flush();
  });
  return chunks;
}

// ── PDF reading order ────────────────────────────────────────────────────────────────────────

/** A piece of text on a PDF page: its baseline (y grows upwards), left edge, width, font size. */
export interface PdfRun {
  str: string;
  x: number;
  y: number;
  width: number;
  size: number;
}

interface Block {
  runs: PdfRun[];
  top: number;
  bottom: number;
  left: number;
  right: number;
}

const median = (values: number[]) => {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)]!;
};

/**
 * A page's text in reading order. PDFs often draw tables (and other boxes) after the body
 * text, so the plain text order puts a table at the end of its page. The runs are cut into
 * blocks where the text jumps back up the page or leaves a gap, and a block that jumps back up
 * goes before the first block below it that it shares columns with. Side-by-side columns don't
 * share columns, so they keep their order.
 */
export function pageText(runs: PdfRun[]): string {
  const used = runs.filter((run) => run.str.trim());
  // The usual step from one line to the next: a gap well beyond it ends a block.
  const steps: number[] = [];
  for (let index = 1; index < used.length; index++) {
    const step = used[index - 1]!.y - used[index]!.y;
    if (step > used[index]!.size * 0.5) steps.push(step);
  }
  const lineStep = median(steps) || 14;

  const blocks: Block[] = [];
  let current: Block | null = null;
  for (const run of used) {
    const size = run.size || 10;
    if (current) {
      const last = current.runs[current.runs.length - 1]!;
      const down = last.y - run.y;
      if (down < -size * 0.6 || down > lineStep * 1.6) current = null;
    }
    if (!current) {
      current = { runs: [], top: run.y, bottom: run.y, left: run.x, right: run.x + run.width };
      blocks.push(current);
    }
    current.runs.push(run);
    current.top = Math.max(current.top, run.y);
    current.bottom = Math.min(current.bottom, run.y);
    current.left = Math.min(current.left, run.x);
    current.right = Math.max(current.right, run.x + run.width);
  }

  const placed: Block[] = [];
  for (const block of blocks) {
    const last = placed[placed.length - 1];
    const tolerance = (block.runs[0]!.size || 10) * 0.5;
    if (last && block.top > last.bottom + tolerance) {
      const at = placed.findIndex(
        (other) =>
          other.top < block.top - tolerance && other.left < block.right && block.left < other.right,
      );
      if (at >= 0) {
        placed.splice(at, 0, block);
        continue;
      }
    }
    placed.push(block);
  }

  return placed
    .map((block) => {
      let text = '';
      let previous: PdfRun | null = null;
      for (const run of block.runs) {
        if (previous) {
          const sameLine = Math.abs(previous.y - run.y) < (run.size || 10) * 0.5;
          if (!sameLine) text += '\n';
          else if (!/\s$/.test(text) && !/^\s/.test(run.str)) {
            const gap = run.x - (previous.x + previous.width);
            if (gap > (run.size || 10) * 0.15) text += ' ';
          }
        }
        text += run.str;
        previous = run;
      }
      return text;
    })
    .join('\n');
}

/**
 * Pages without their running headers and footers: a line among the first or last two of a
 * page that comes back on most pages ("Page 3 of 7" counts as "Page 1 of 7"). Otherwise they
 * end up in the middle of text that runs on to the next page.
 */
export function withoutRunningLines(pages: string[]): string[] {
  if (pages.length < 3) return pages;
  const keyOf = (line: string) => line.trim().toLowerCase().replace(/\d+/g, '#');
  const edges = (lines: string[]) => [...lines.slice(0, 2), ...lines.slice(-2)];
  const split = pages.map((page) => page.split('\n'));
  const count = new Map<string, number>();
  for (const lines of split) {
    for (const key of new Set(edges(lines).map(keyOf))) {
      if (key) count.set(key, (count.get(key) ?? 0) + 1);
    }
  }
  const running = new Set(
    [...count]
      // Headers and footers are short: longer text that happens to repeat stays.
      .filter(
        ([key, pagesWith]) =>
          pagesWith >= Math.ceil(pages.length * 0.6) && key.split(/\s+/).length <= 10,
      )
      .map(([key]) => key),
  );
  if (!running.size) return pages;
  return split.map((lines) => {
    const drop = new Set<number>();
    const seen = new Set<string>();
    const edge = [0, 1, lines.length - 2, lines.length - 1].filter(
      (index, i, all) => index >= 0 && all.indexOf(index) === i,
    );
    for (const index of edge) {
      const key = keyOf(lines[index]!);
      if (running.has(key) && !seen.has(key)) {
        seen.add(key);
        drop.add(index);
      }
    }
    return lines.filter((_, index) => !drop.has(index)).join('\n');
  });
}

/** The pages of text in a file. */
async function pagesOf(data: Buffer, mimeType: string): Promise<string[]> {
  if (mimeType === 'application/pdf') {
    const { getDocumentProxy } = await import('unpdf');
    const pdf = await getDocumentProxy(new Uint8Array(data));
    const pages: string[] = [];
    for (let number = 1; number <= pdf.numPages; number++) {
      const page = await pdf.getPage(number);
      const content = await page.getTextContent();
      const runs: PdfRun[] = [];
      for (const item of content.items) {
        if (!('str' in item)) continue;
        const [a, b, , d, x, y] = item.transform as number[];
        runs.push({
          str: item.str,
          x: x!,
          y: y!,
          width: item.width,
          size: Math.abs(d!) || Math.hypot(a!, b!) || item.height || 10,
        });
      }
      pages.push(pageText(runs));
    }
    return withoutRunningLines(pages);
  }
  return [data.toString('utf8')];
}

export async function extractDocument(data: Buffer, mimeType: string): Promise<ExtractedDocument> {
  const pages = await pagesOf(data, mimeType);
  const chunks = chunkPages(pages);
  const characters = chunks.reduce((sum, chunk) => sum + chunk.text.length, 0);
  return {
    status: characters < MIN_TEXT ? 'no-text' : 'ready',
    pages: pages.length,
    characters,
    chunks: characters < MIN_TEXT ? [] : chunks,
  };
}
