import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { CACHE_TAGS, getCms, getSite } from '@/cms';
import { cacheFor } from '@/cms/client';
import { FilePreview } from '@/components/blocks/FilePreview';
import {
  downloadHref,
  fileHref,
  fileTitle,
  formatFileSize,
  PDF_TYPE,
  type PdfFile,
} from '@/lib/content/files';

/**
 * /files/<media id>/view: a PDF of this site's media library in the site's own viewer, inside the
 * site's header and footer. The File block's Preview opens it in a new tab. Its own viewer, not
 * the browser's: phones (Android) download a PDF instead of showing it. Only this site's PDFs.
 */
type Props = { params: Promise<{ id: string }> };

async function fileOf(params: Props['params']): Promise<PdfFile | null> {
  const { id } = await params;
  if (!/^\d{1,12}$/.test(id)) return null;
  const site = await getSite();
  if (!site) return null;
  const file = await getCms().content.siteFile(
    site.id,
    Number(id),
    cacheFor(CACHE_TAGS.site(site.id)),
  );
  if (!file?.filename || file.mimeType !== PDF_TYPE) return null;
  return { id: file.id, filename: file.filename, filesize: file.filesize ?? null };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const file = await fileOf(params);
  if (!file) return {};
  return {
    title: `${fileTitle(null, file.filename)} (PDF)`,
    // The PDF itself is the document; this page only shows it.
    robots: { index: false, follow: true },
  };
}

export default async function FileViewPage({ params }: Props) {
  const file = await fileOf(params);
  if (!file) notFound();
  return (
    <main className="mx-auto w-full max-w-5xl px-3 py-6 sm:px-6 sm:py-10">
      <FilePreview
        src={fileHref(file)}
        downloadHref={downloadHref(file)}
        filename={file.filename}
        title={fileTitle(null, file.filename)}
        size={formatFileSize(file.filesize)}
        height="page"
        heading
      />
    </main>
  );
}
