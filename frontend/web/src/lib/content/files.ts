/**
 * PDFs of the File block, served from the site's own domain: /files/<media id>/<file name>, which
 * next.config.ts rewrites to the route in src/app/api/files. `?download=1` saves the file instead
 * of opening it.
 */

export const PDF_TYPE = 'application/pdf';

/** The parts of a Media document a File block uses. */
export type PdfFile = {
  id: number | string;
  filename: string;
  filesize?: number | null;
};

/** A populated upload field holding a PDF, or null (empty, not populated, or another type). */
export function asPdf(value: unknown): PdfFile | null {
  if (!value || typeof value !== 'object') return null;
  const media = value as {
    id?: unknown;
    filename?: unknown;
    mimeType?: unknown;
    filesize?: unknown;
  };
  if (media.mimeType !== PDF_TYPE) return null;
  if (typeof media.filename !== 'string' || !media.filename) return null;
  if (typeof media.id !== 'number' && typeof media.id !== 'string') return null;
  return {
    id: media.id,
    filename: media.filename,
    filesize: typeof media.filesize === 'number' ? media.filesize : null,
  };
}

/** Where the site serves the file (opens it in the browser). */
export const fileHref = (file: Pick<PdfFile, 'id' | 'filename'>): string =>
  `/files/${encodeURIComponent(String(file.id))}/${encodeURIComponent(file.filename)}`;

/** The site's page showing the file in its viewer (Preview opens it in a new tab). */
export const viewHref = (file: Pick<PdfFile, 'id'>): string =>
  `/files/${encodeURIComponent(String(file.id))}/view`;

/** The same file, saved instead of opened. */
export const downloadHref = (file: Pick<PdfFile, 'id' | 'filename'>): string =>
  `${fileHref(file)}?download=1`;

/** "1.2 MB", "350 KB"; empty when unknown. */
export function formatFileSize(bytes: number | null | undefined): string {
  if (!bytes || bytes < 0) return '';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1).replace(/\.0$/, '')} MB`;
}

/** The title shown: the editor's, else the file name without ".pdf". */
export const fileTitle = (title: string | null | undefined, filename: string): string =>
  title?.trim() || filename.replace(/\.pdf$/i, '');

/**
 * Content-Disposition for a file: opened in the browser or saved, under its own name. The plain
 * `filename` keeps ASCII only (quotes and controls dropped); `filename*` carries the exact name.
 */
export function contentDisposition(filename: string, download: boolean): string {
  const ascii = filename.replace(/[^\x20-\x7e]/g, '_').replace(/["\\]/g, '_');
  const exact = encodeURIComponent(filename).replace(
    /['()*]/g,
    (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`,
  );
  return `${download ? 'attachment' : 'inline'}; filename="${ascii}"; filename*=UTF-8''${exact}`;
}
