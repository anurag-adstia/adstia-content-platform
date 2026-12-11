import {
  asPdf,
  downloadHref,
  fileHref,
  fileTitle,
  formatFileSize,
} from '@/lib/content/files';
import { studioRequest } from '@/lib/studio/store';

import type { BlockProps } from './types';

const PREVIEW_HEIGHT = { short: 'h-[560px]', tall: 'h-[880px]' } as const;

const LINK =
  'inline-flex items-center justify-center gap-1.5 rounded-full px-5 py-2.5 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2';

function PdfIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="size-10 shrink-0 text-red-600"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
    >
      <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Z" />
      <path d="M14 3v5h5" />
      <text x="12" y="17.5" textAnchor="middle" fontSize="5.5" fontWeight="700" fill="currentColor" stroke="none">
        PDF
      </text>
    </svg>
  );
}

/**
 * file: a PDF of the site's media library, shown inside the page with Open and Download
 * (display "preview", the default), or as a card with them ("card"). On phones, which mostly
 * cannot show a PDF inside a page, the preview gives way to the card. The file is served from
 * the site's own domain (src/app/api/files).
 */
export function FileBlock({ block }: BlockProps<'file'>) {
  const file = asPdf(block.file);
  if (!file) {
    // Only a draft can lack its file (publishing requires one): the editor sees what to do.
    return (
      <div className="my-4 rounded-2xl border border-dashed border-gray-300 p-6 text-center text-sm text-gray-500">
        File: choose a PDF in the editor.
      </div>
    );
  }
  const title = fileTitle(block.title, file.filename);
  const details = ['PDF', formatFileSize(file.filesize)].filter(Boolean).join(' · ');
  const preview = block.display !== 'card';
  const height = PREVIEW_HEIGHT[block.previewHeight === 'tall' ? 'tall' : 'short'];
  const inStudio = studioRequest().paths !== null;

  return (
    <figure className="fileBlock my-6 overflow-hidden rounded-2xl border border-gray-200 bg-white">
      {preview && inStudio && (
        // Studio previews run in a sandboxed frame, where browsers never show PDFs.
        <div
          className={`hidden w-full flex-col items-center justify-center gap-1 border-b border-gray-200 bg-gray-50 text-center text-sm text-gray-500 md:flex ${height}`}
        >
          <span className="block font-semibold text-gray-700">PDF preview</span>
          <span className="block">The file shows here on the published page.</span>
        </div>
      )}
      {preview && !inStudio && (
        <iframe
          src={`${fileHref(file)}#view=FitH`}
          title={`${title} (PDF)`}
          loading="lazy"
          className={`hidden w-full border-0 border-b border-gray-200 bg-gray-50 md:block ${height}`}
        />
      )}
      <figcaption className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:p-5">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <PdfIcon />
          {/* Spans, not paragraphs: the rich text around the block styles its paragraphs. */}
          <div className="min-w-0 leading-snug">
            <span className="text-primary-blue-dark block truncate text-base font-semibold">
              {title}
            </span>
            {block.description && (
              <span className="mt-0.5 block text-sm text-gray-600">{block.description}</span>
            )}
            <span className="mt-1 block text-xs text-gray-500">{details}</span>
          </div>
        </div>
        <div className="flex shrink-0 gap-2">
          <a
            href={fileHref(file)}
            target="_blank"
            rel="noopener"
            className={`${LINK} border-primary-200 text-primary-blue-dark border bg-white hover:bg-gray-50`}
          >
            Open
            <span className="sr-only"> {title} (PDF, opens in a new tab)</span>
          </a>
          <a
            href={downloadHref(file)}
            download={file.filename}
            className={`${LINK} bg-secondary-300 text-neutrals-50 hover:opacity-90`}
          >
            Download
            <span className="sr-only">
              {' '}
              {title} ({details})
            </span>
          </a>
        </div>
      </figcaption>
    </figure>
  );
}
