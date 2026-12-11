import {
  asPdf,
  downloadHref,
  fileHref,
  fileTitle,
  formatFileSize,
  viewHref,
} from '@/lib/content/files';

import {
  DownloadIcon,
  FileHeader,
  PRIMARY_BUTTON,
  PreviewIcon,
  SECONDARY_BUTTON,
  fileDetails,
} from './fileParts';
import { FilePreview } from './FilePreviewLazy';
import type { PdfViewerHeight } from './PdfViewer';
import type { BlockProps } from './types';

const HEIGHTS: readonly PdfViewerHeight[] = ['auto', 'short', 'tall'];

/**
 * file: a PDF of the site's media library. By default ("card") a card with Preview, which opens
 * the file in the site's viewer page in a new tab (src/app/files/[id]/view), and Download. With
 * "preview" the file shows inside the page, in the same viewer (PdfViewer: it draws the pages
 * itself, so it works the same in every browser and on phones). The file is served from the
 * site's own domain (src/app/api/files).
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
  const size = formatFileSize(file.filesize);

  // Only blocks set to show the file in the page; the default, and blocks saved without a
  // display, show the card.
  if (block.display === 'preview') {
    // Blocks saved before "Auto" existed keep their Short or Tall.
    const height = HEIGHTS.find((h) => h === block.previewHeight) ?? 'auto';
    return (
      <FilePreview
        src={fileHref(file)}
        downloadHref={downloadHref(file)}
        filename={file.filename}
        title={title}
        description={block.description}
        size={size}
        height={height}
      />
    );
  }

  const details = fileDetails(size);
  return (
    <figure className="fileBlock my-6 overflow-hidden rounded-2xl border border-gray-200 bg-white">
      <FileHeader title={title} description={block.description} details={details}>
        <a href={viewHref(file)} target="_blank" rel="noopener" className={SECONDARY_BUTTON}>
          <PreviewIcon />
          Preview
          <span className="sr-only"> {title} (PDF, opens in a new tab)</span>
        </a>
        <a href={downloadHref(file)} download={file.filename} className={PRIMARY_BUTTON}>
          <DownloadIcon />
          Download
          <span className="sr-only">
            {' '}
            {title} ({details})
          </span>
        </a>
      </FileHeader>
    </figure>
  );
}
