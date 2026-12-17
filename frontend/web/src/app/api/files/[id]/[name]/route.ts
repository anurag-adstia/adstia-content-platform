import type { NextRequest } from 'next/server';

import { CACHE_TAGS, getCms, getSite } from '@/cms';
import { cacheFor } from '@/cms/client';
import { getEnv } from '@/env';
import { contentDisposition, fileHref, PDF_TYPE } from '@/lib/content/files';

/**
 * A PDF of the requesting site's media library (the File block), from the site's own domain:
 * /files/<id>/<name> (rewritten here by next.config.ts). Serves only PDFs of this site, fetched
 * only from the CMS, so it is not an open proxy. `?download=1` saves it instead of opening it.
 */
type Params = { params: Promise<{ id: string; name: string }> };

const decoded = (value: string) => {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
};

const notFound = () => new Response('Not found', { status: 404 });

/** Headers passed on from the CMS, so viewers can fetch parts of large files. */
const PASSED = ['content-length', 'content-range', 'accept-ranges', 'last-modified', 'etag'];

export async function GET(req: NextRequest, { params }: Params) {
  const { id: rawId, name } = await params;
  if (!/^\d{1,12}$/.test(rawId)) return notFound();
  const site = await getSite();
  if (!site) return notFound();

  const file = await getCms().content.siteFile(
    site.id,
    Number(rawId),
    cacheFor(CACHE_TAGS.site(site.id)),
  );
  if (!file?.filename || !file.url || file.mimeType !== PDF_TYPE) return notFound();
  const filename = file.filename;

  const download = req.nextUrl.searchParams.has('download');
  // One address per file: an old or mistyped name moves to the current one.
  if (name !== filename && decoded(name) !== filename) {
    const to = new URL(fileHref({ id: file.id, filename }), req.nextUrl.origin);
    if (download) to.searchParams.set('download', '1');
    return Response.redirect(to, 308);
  }

  const cms = new URL(getEnv().CMS_URL);
  const source = new URL(file.url, cms);
  if (source.host !== cms.host) return new Response('Bad gateway', { status: 502 });

  const range = req.headers.get('range');
  let upstream: Response;
  try {
    upstream = await fetch(source, {
      redirect: 'error',
      cache: 'no-store',
      headers: range ? { range } : undefined,
    });
  } catch (error) {
    console.error('[files]', error);
    return new Response('Bad gateway', { status: 502 });
  }
  if (upstream.status === 404) return notFound();
  if (!upstream.ok || !upstream.body) return new Response('Bad gateway', { status: 502 });

  const headers = new Headers({
    'Content-Type': PDF_TYPE,
    'Content-Disposition': contentDisposition(filename, download),
    'X-Content-Type-Options': 'nosniff',
    // Short: a replaced or deleted file must not linger in browsers and caches for long.
    'Cache-Control': 'public, max-age=3600',
  });
  for (const key of PASSED) {
    const value = upstream.headers.get(key);
    if (value) headers.set(key, value);
  }
  // Streamed, never buffered: large PDFs stay within the host's memory and response limits.
  return new Response(upstream.body, { status: upstream.status, headers });
}
