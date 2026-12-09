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

/** The pages of text in a file. */
async function pagesOf(data: Buffer, mimeType: string): Promise<string[]> {
  if (mimeType === 'application/pdf') {
    const { extractText, getDocumentProxy } = await import('unpdf');
    const pdf = await getDocumentProxy(new Uint8Array(data));
    const { text } = await extractText(pdf, { mergePages: false });
    return text;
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
