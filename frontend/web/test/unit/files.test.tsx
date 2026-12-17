import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  asPdf,
  contentDisposition,
  downloadHref,
  fileHref,
  fileTitle,
  formatFileSize,
  viewHref,
} from '../../src/lib/content/files';

describe('File block helpers', () => {
  it('takes populated PDFs only', () => {
    expect(asPdf({ id: 4, filename: 'a.pdf', mimeType: 'application/pdf', filesize: 10 })).toEqual({
      id: 4,
      filename: 'a.pdf',
      filesize: 10,
    });
    expect(asPdf(4)).toBeNull();
    expect(asPdf({ id: 4, filename: 'a.png', mimeType: 'image/png' })).toBeNull();
    expect(asPdf({ id: 4, mimeType: 'application/pdf' })).toBeNull();
    expect(asPdf(null)).toBeNull();
  });

  it("builds the site's address for the file, encoded", () => {
    const file = { id: 42, filename: 'medicare guide (2025).pdf' };
    expect(fileHref(file)).toBe('/files/42/medicare%20guide%20(2025).pdf');
    expect(downloadHref(file)).toBe('/files/42/medicare%20guide%20(2025).pdf?download=1');
  });

  it('formats sizes and titles', () => {
    expect(formatFileSize(1_258_291)).toBe('1.2 MB');
    expect(formatFileSize(2 * 1024 * 1024)).toBe('2 MB');
    expect(formatFileSize(350 * 1024)).toBe('350 KB');
    expect(formatFileSize(100)).toBe('1 KB');
    expect(formatFileSize(null)).toBe('');
    expect(fileTitle('  ', 'plan-guide.PDF')).toBe('plan-guide');
    expect(fileTitle('Plan guide', 'x.pdf')).toBe('Plan guide');
  });

  it('opens or saves the file under its exact name, with a safe ASCII fallback', () => {
    expect(contentDisposition('guide.pdf', false)).toBe(
      `inline; filename="guide.pdf"; filename*=UTF-8''guide.pdf`,
    );
    expect(contentDisposition('ré"sumé (1).pdf', true)).toBe(
      `attachment; filename="r__sum_ (1).pdf"; filename*=UTF-8''r%C3%A9%22sum%C3%A9%20%281%29.pdf`,
    );
  });
});

const site = { id: 3 };
const siteFile = vi.fn();
vi.mock('@/cms', () => ({
  CACHE_TAGS: { site: (id: number) => `site:${id}` },
  getSite: async () => site,
  getCms: () => ({ content: { siteFile } }),
}));
vi.mock('@/cms/client', () => ({ cacheFor: (...tags: string[]) => ({ tags }) }));
vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('NOT_FOUND');
  },
}));

const { GET } = await import('../../src/app/api/files/[id]/[name]/route');

const PDF = {
  id: 42,
  filename: 'guide.pdf',
  mimeType: 'application/pdf',
  url: '/api/media/file/guide.pdf',
};

const call = (id: string, name: string, query = '', headers: Record<string, string> = {}) => {
  const url = `http://site.test/files/${id}/${name}${query}`;
  const req = new Request(url, { headers }) as Request & { nextUrl: URL };
  req.nextUrl = new URL(url);
  return GET(req as never, { params: Promise.resolve({ id, name }) });
};

describe('GET /files/<id>/<name>', () => {
  const upstream = vi.fn();
  beforeEach(() => {
    vi.stubEnv('CMS_URL', 'http://cms.test');
    vi.stubGlobal('fetch', upstream);
    siteFile.mockResolvedValue(PDF);
    upstream.mockResolvedValue(
      new Response('%PDF-1.7', {
        headers: { 'content-type': 'application/pdf', 'content-length': '8' },
      }),
    );
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it("streams the site's PDF from the CMS, to open in the browser", async () => {
    const response = await call('42', 'guide.pdf');
    expect(response.status).toBe(200);
    expect(await response.text()).toBe('%PDF-1.7');
    expect(response.headers.get('content-type')).toBe('application/pdf');
    expect(response.headers.get('content-disposition')).toMatch(/^inline; filename="guide.pdf"/);
    expect(response.headers.get('x-content-type-options')).toBe('nosniff');
    expect(response.headers.get('content-length')).toBe('8');
    expect(siteFile).toHaveBeenCalledWith(3, 42, { tags: ['site:3'] });
    expect(String(upstream.mock.calls[0]?.[0])).toBe('http://cms.test/api/media/file/guide.pdf');
  });

  it('saves the file with ?download=1', async () => {
    const response = await call('42', 'guide.pdf', '?download=1');
    expect(response.headers.get('content-disposition')).toMatch(
      /^attachment; filename="guide.pdf"/,
    );
  });

  it('passes byte ranges through, for viewers of large files', async () => {
    upstream.mockResolvedValue(
      new Response('PDF', {
        status: 206,
        headers: { 'content-range': 'bytes 0-2/8', 'accept-ranges': 'bytes' },
      }),
    );
    const response = await call('42', 'guide.pdf', '', { range: 'bytes=0-2' });
    expect(response.status).toBe(206);
    expect(response.headers.get('content-range')).toBe('bytes 0-2/8');
    expect(upstream.mock.calls[0]?.[1]).toMatchObject({ headers: { range: 'bytes=0-2' } });
  });

  it('moves an old or mistyped name to the current one', async () => {
    const response = await call('42', 'old-name.pdf', '?download=1');
    expect(response.status).toBe(308);
    expect(response.headers.get('location')).toBe('http://site.test/files/42/guide.pdf?download=1');
    expect(upstream).not.toHaveBeenCalled();
  });

  it('accepts an encoded name', async () => {
    siteFile.mockResolvedValue({ ...PDF, filename: 'plan guide.pdf' });
    const response = await call('42', 'plan%20guide.pdf');
    expect(response.status).toBe(200);
  });

  it("refuses another site's file, a non-PDF and a bad id", async () => {
    siteFile.mockResolvedValue(null);
    expect((await call('42', 'guide.pdf')).status).toBe(404);
    siteFile.mockResolvedValue({ ...PDF, mimeType: 'image/png' });
    expect((await call('42', 'guide.pdf')).status).toBe(404);
    expect((await call('4x', 'guide.pdf')).status).toBe(404);
    expect(upstream).not.toHaveBeenCalled();
  });

  it('fetches from the CMS only', async () => {
    siteFile.mockResolvedValue({ ...PDF, url: 'https://elsewhere.test/guide.pdf' });
    expect((await call('42', 'guide.pdf')).status).toBe(502);
    expect(upstream).not.toHaveBeenCalled();
  });

  it('answers 404 when the CMS no longer has the file, 502 when it fails', async () => {
    upstream.mockResolvedValue(new Response('gone', { status: 404 }));
    expect((await call('42', 'guide.pdf')).status).toBe(404);
    upstream.mockRejectedValue(new Error('down'));
    expect((await call('42', 'guide.pdf')).status).toBe(502);
  });
});

describe('/files/<id>/view (Preview)', () => {
  const page = async (id: string) => {
    const { default: FileViewPage, generateMetadata } =
      await import('../../src/app/files/[id]/view/page');
    const params = Promise.resolve({ id });
    return {
      html: renderToStaticMarkup(await FileViewPage({ params })),
      metadata: await generateMetadata({ params }),
    };
  };
  afterEach(() => vi.clearAllMocks());

  it('links from the block to the viewer page', () => {
    expect(viewHref({ id: 42 })).toBe('/files/42/view');
  });

  it("shows this site's PDF in the viewer, titled, with Download, and keeps it out of search", async () => {
    siteFile.mockResolvedValue({ ...PDF, filesize: 2048 });
    const { html, metadata } = await page('42');
    expect(siteFile).toHaveBeenCalledWith(3, 42, { tags: ['site:3'] });
    expect(html).toMatch(/<h1[^>]*>guide<\/h1>/);
    expect(html).toContain('PDF · 2 KB');
    expect(html).toContain('role="toolbar"');
    expect(html).toContain('href="/files/42/guide.pdf?download=1"');
    expect(metadata).toMatchObject({
      title: 'guide (PDF)',
      robots: { index: false, follow: true },
    });
  });

  it('is not found for a bad id, another type, or a file not of this site', async () => {
    await expect(page('abc')).rejects.toThrow('NOT_FOUND');
    expect(siteFile).not.toHaveBeenCalled();
    siteFile.mockResolvedValue({ ...PDF, mimeType: 'image/png' });
    await expect(page('42')).rejects.toThrow('NOT_FOUND');
    siteFile.mockResolvedValue(null);
    await expect(page('43')).rejects.toThrow('NOT_FOUND');
  });
});
