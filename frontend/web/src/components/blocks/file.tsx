import { asPdf, downloadHref, formatFileSize, viewHref } from '@/lib/content/files';
import { studioRequest } from '@/lib/studio/store';

import { DownloadIcon, PdfBadgeIcon, PreviewIcon, fileDetails } from './fileParts';
import type { BlockProps } from './types';

const CARD_BUTTON =
  'inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-medium no-underline transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600';
const CARD_SECONDARY = `${CARD_BUTTON} border border-gray-300 bg-white text-gray-700 hover:bg-gray-50`;
const CARD_PRIMARY = `${CARD_BUTTON} border border-neutral-900 bg-neutral-900 text-white hover:bg-black`;

/**
 * file: a PDF of the site's media library, as a card that tells the reader there is a file:
 * its name, description and size, with Preview, which opens the file in the site's viewer page
 * in a new tab (src/app/files/[id]/view), and Download. The PDF itself is never shown in the
 * page, and nothing of it loads with the page. The file is served from the site's own domain
 * (src/app/api/files).
 */
export function FileBlock({ block }: BlockProps<'file'>) {
  const file = asPdf(block.file);
  if (!file) {
    // A draft without its file yet, or a live page whose file was deleted from Assets: the
    // editor sees what to do in the preview, readers see nothing.
    if (!studioRequest().paths) return null;
    return (
      <div className="my-4 rounded-2xl border border-dashed border-gray-300 p-6 text-center text-sm text-gray-500">
        File: choose a PDF in the editor.
      </div>
    );
  }
  // The editor's title, else the file's own name, as people see it in a folder.
  const title = block.title?.trim() || file.filename;
  const details = fileDetails(formatFileSize(file.filesize));
  return (
    <figure className="fileBlock my-6 w-full max-w-xl rounded-xl border border-gray-200 bg-white p-3 shadow-[0_1px_2px_rgba(16,24,40,0.05)] sm:p-4">
      <figcaption className="flex items-start gap-3">
        <PdfBadgeIcon />
        {/* Spans, not paragraphs: the rich text around the block styles its paragraphs. */}
        <span className="block min-w-0 flex-1 leading-snug">
          <span className="block truncate text-sm font-semibold text-gray-900">{title}</span>
          {block.description && (
            <span className="mt-0.5 block text-xs text-gray-600">{block.description}</span>
          )}
          <span className="mt-0.5 block text-xs text-gray-500">{details}</span>
        </span>
        <span className="shrink-0 rounded-md border border-gray-200 bg-gray-50 px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-gray-600">
          PDF
        </span>
      </figcaption>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <a href={viewHref(file)} target="_blank" rel="noopener" className={CARD_SECONDARY}>
          <PreviewIcon />
          Preview
          <span className="sr-only"> {title} (opens in a new tab)</span>
        </a>
        <a href={downloadHref(file)} download={file.filename} className={CARD_PRIMARY}>
          <DownloadIcon />
          Download
          <span className="sr-only">
            {' '}
            {title} ({details})
          </span>
        </a>
      </div>
    </figure>
  );
}
