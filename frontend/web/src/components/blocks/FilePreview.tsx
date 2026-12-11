'use client';

import { useState } from 'react';

import { DownloadIcon, FileHeader, PRIMARY_BUTTON, fileDetails } from './fileParts';
import PdfViewer from './PdfViewer';

/**
 * The file's viewer page (/files/<id>/view), which the File block's Preview opens in a new tab:
 * the header (title, details, Download), then the PDF viewer.
 */
export function FilePreview({
  src,
  downloadHref,
  filename,
  title,
  description,
  size,
  heading = false,
}: {
  src: string;
  downloadHref: string;
  filename: string;
  title: string;
  description?: string | null;
  size: string;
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
      <PdfViewer key={src} src={src} title={title} downloadHref={downloadHref} onPages={setPages} />
    </figure>
  );
}
