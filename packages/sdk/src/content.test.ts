import { describe, expect, it, vi } from 'vitest';

import { createCmsClient } from './index.js';

const json = (body: unknown) => Response.json(body);

const client = (handler: (url: URL) => unknown) => {
  const fetchMock = vi.fn(async (input: string | URL | Request, _init?: RequestInit) =>
    json(handler(new URL(String(input)))),
  );
  return { cms: createCmsClient({ baseUrl: 'http://cms.test', fetch: fetchMock }), fetchMock };
};

describe('content api', () => {
  it('finds a site by its lowercased domain', async () => {
    const { cms, fetchMock } = client(() => ({ docs: [{ id: 7, name: 'A' }], totalDocs: 1 }));
    await expect(cms.content.siteByDomain('Example.COM')).resolves.toMatchObject({ id: 7 });
    const url = new URL(String(fetchMock.mock.calls[0]?.[0]));
    expect(url.pathname).toBe('/api/sites');
    expect(url.searchParams.get('where[domains.domain][equals]')).toBe('example.com');
    expect(url.searchParams.get('where[status][equals]')).toBe('active');
  });

  it("finds a site's PDF only: its id, its site and the PDF type", async () => {
    const { cms, fetchMock } = client(() => ({ docs: [{ id: 5, filename: 'a.pdf' }], totalDocs: 1 }));
    await expect(cms.content.siteFile(3, 5)).resolves.toMatchObject({ filename: 'a.pdf' });
    const url = new URL(String(fetchMock.mock.calls[0]?.[0]));
    expect(url.pathname).toBe('/api/media');
    expect(url.searchParams.get('where[and][0][id][equals]')).toBe('5');
    expect(url.searchParams.get('where[and][1][site][equals]')).toBe('3');
    expect(url.searchParams.get('where[and][2][mimeType][equals]')).toBe('application/pdf');
  });

  it('has no file when the site has no such PDF', async () => {
    const { cms } = client(() => ({ docs: [], totalDocs: 0 }));
    await expect(cms.content.siteFile(3, 5)).resolves.toBeNull();
  });

  it('prefers a page over an author at the same path and filters published content', async () => {
    const { cms, fetchMock } = client((url) =>
      url.pathname === '/api/pages'
        ? { docs: [{ id: 1, template: 'home' }], totalDocs: 1 }
        : { docs: [{ id: 2 }], totalDocs: 1 },
    );
    const match = await cms.content.pageByPath(3, '/');
    expect(match).toMatchObject({ collection: 'pages', doc: { id: 1 } });
    const url = new URL(String(fetchMock.mock.calls[0]?.[0]));
    expect(url.searchParams.get('where[and][0][site][equals]')).toBe('3');
    expect(url.searchParams.get('where[and][1][path][equals]')).toBe('/');
    expect(url.searchParams.get('where[and][2][_status][equals]')).toBe('published');
    expect(url.searchParams.has('draft')).toBe(false);
  });

  it('reads drafts uncached and without the published filter', async () => {
    const { cms, fetchMock } = client(() => ({ docs: [], totalDocs: 0 }));
    await expect(cms.content.pageByPath(3, '/x', { draft: true })).resolves.toBeNull();
    const [input, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    const url = new URL(input);
    expect(url.searchParams.get('draft')).toBe('true');
    expect(url.searchParams.has('where[and][2][_status][equals]')).toBe(false);
    expect(init.cache).toBe('no-store');
  });

  it('reads a preview page with its token, uncached', async () => {
    const { cms, fetchMock } = client(() => ({ id: 7, path: '/x' }));
    await expect(cms.content.previewPage('a.b')).resolves.toEqual({
      collection: 'pages',
      doc: { id: 7, path: '/x' },
    });
    const [input, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    const url = new URL(input);
    expect(url.pathname).toBe('/api/studio/preview-page');
    expect(url.searchParams.get('token')).toBe('a.b');
    expect(init.cache).toBe('no-store');
  });

  it('treats a refused preview token as no page, and other failures as errors', async () => {
    for (const status of [401, 403, 404]) {
      const fetchMock = vi.fn(async () => new Response('no', { status }));
      const cms = createCmsClient({ baseUrl: 'http://cms.test', fetch: fetchMock });
      await expect(cms.content.previewPage('a.b')).resolves.toBeNull();
    }
    const fetchMock = vi.fn(async () => new Response('down', { status: 500 }));
    const cms = createCmsClient({ baseUrl: 'http://cms.test', fetch: fetchMock });
    await expect(cms.content.previewPage('a.b')).rejects.toThrow('500');
  });

  it('passes cache tags to Next.js on published reads', async () => {
    const { cms, fetchMock } = client(() => ({ docs: [], totalDocs: 0 }));
    await cms.content.siteSettings(3, { tags: ['nav:3'], revalidate: 60 });
    const init = fetchMock.mock.calls[0]?.[1] as { next?: unknown };
    expect(init.next).toEqual({ tags: ['nav:3'], revalidate: 60 });
  });

  it('merges pages and authors into a sorted sitemap', async () => {
    const { cms } = client((url) =>
      url.pathname === '/api/pages'
        ? {
            docs: [
              { path: '/b', pageType: { id: 5, article: true }, updatedAt: 't1' },
              { path: '/c', pageType: { id: 6, article: false }, updatedAt: 't3' },
              { path: null, updatedAt: 't' },
            ],
          }
        : { docs: [{ path: '/authors/a', updatedAt: 't2' }] },
    );
    await expect(cms.content.sitemap(1)).resolves.toEqual([
      { collection: 'authors', path: '/authors/a', updatedAt: 't2' },
      { collection: 'pages', path: '/b', article: true, updatedAt: 't1' },
      { collection: 'pages', path: '/c', article: false, updatedAt: 't3' },
    ]);
  });
});
