'use client';

import { useState } from 'react';

import { FileHeader, PRIMARY_BUTTON, fileDetails } from './fileParts';
import PdfViewer, { type PdfViewerHeight } from './PdfViewer';

/** The File block's "Preview + download" display: the header, then the PDF viewer. */
export function FilePreview({
  src,
  downloadHref,
  filename,
  title,
  description,
  size,
  height,
}: {
  src: string;
  downloadHref: string;
  filename: string;
  title: string;
  description?: string | null;
  size: string;
  height: PdfViewerHeight;
}) {
  const [pages, setPages] = useState<number | null>(null);
  const details = fileDetails(size, pages);
  return (
    <figure className="fileBlock my-6 overflow-hidden rounded-2xl border border-gray-200 bg-white">
      <FileHeader
        title={title}
        description={description}
        details={details}
        className="border-b border-gray-200"
      >
        <a href={downloadHref} download={filename} className={PRIMARY_BUTTON}>
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="size-4"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M12 4v11M7 10l5 5 5-5M5 20h14" />
          </svg>
          Download
          <span className="sr-only">
            {' '}
            {title} ({details})
          </span>
        </a>
      </FileHeader>
      <PdfViewer
        key={src}
        src={src}
        title={title}
        height={height}
        downloadHref={downloadHref}
        onPages={setPages}
      />
    </figure>
  );
}
