'use client';

import { useState } from 'react';

import { DownloadIcon, FileHeader, PRIMARY_BUTTON, fileDetails } from './fileParts';
import PdfViewer, { type PdfViewerHeight } from './PdfViewer';

/**
 * The header, then the PDF viewer: the File block's "Show the file in the page" display, and the
 * file's own viewer page (/files/<id>/view, `heading`), which the block's Preview opens.
 */
export function FilePreview({
  src,
  downloadHref,
  filename,
  title,
  description,
  size,
  height,
  heading = false,
}: {
  src: string;
  downloadHref: string;
  filename: string;
  title: string;
  description?: string | null;
  size: string;
  height: PdfViewerHeight;
  heading?: boolean;
}) {
  const [pages, setPages] = useState<number | null>(null);
  const details = fileDetails(size, pages);
  return (
    <figure className="fileBlock my-6 overflow-hidden rounded-2xl border border-gray-200 bg-white">
      <FileHeader
        title={title}
        description={description}
        details={details}
        heading={heading}
        className="border-b border-gray-200"
      >
        <a href={downloadHref} download={filename} className={PRIMARY_BUTTON}>
          <DownloadIcon />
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
