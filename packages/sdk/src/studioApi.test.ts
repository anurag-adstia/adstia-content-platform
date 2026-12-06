import { describe, expect, it, vi } from 'vitest';

import { createStudioClient } from './index.js';

type Handler = (url: URL, init: RequestInit) => Response;

const client = (handler: Handler, authorization?: string) => {
  const fetchMock = vi.fn(async (input: string | URL | Request, init?: RequestInit) =>
    handler(new URL(String(input)), init ?? {}),
  );
  const studio = createStudioClient({
    baseUrl: 'http://cms.test',
    fetch: fetchMock,
    authorization,
  });
  return { studio, fetchMock };
};

const call = (fetchMock: ReturnType<typeof vi.fn>, index = 0) => {
  const [input, init] = fetchMock.mock.calls[index] as [string, RequestInit];
  return { url: new URL(input), init, headers: new Headers(init.headers) };
};

const user = { id: 3, email: 'e@x.dev', role: 'member' };

describe('studio api', () => {
  it('logs in and returns the session', async () => {
    const { studio, fetchMock } = client(() =>
      Response.json({ token: 'jwt', exp: 1_900_000_000, user, message: 'ok' }),
    );
    await expect(studio.login('e@x.dev', 'pw')).resolves.toEqual({
      ok: true,
      token: 'jwt',
      exp: 1_900_000_000,
      user,
    });
    const { url, init } = call(fetchMock);
    expect(url.pathname).toBe('/api/users/login');
    expect(init.method).toBe('POST');
    expect(JSON.parse(String(init.body))).toEqual({ email: 'e@x.dev', password: 'pw' });
    expect(init.cache).toBe('no-store');
  });

  it("reports a refused login with Payload's message, and throws when the CMS is down", async () => {
    const refused = client(() =>
      Response.json(
        { errors: [{ message: 'The email or password provided is incorrect.' }] },
        { status: 401 },
      ),
    );
    await expect(refused.studio.login('e@x.dev', 'bad')).resolves.toEqual({
      ok: false,
      status: 401,
      message: 'The email or password provided is incorrect.',
    });
    const down = client(() => new Response('oops', { status: 502 }));
    await expect(down.studio.login('e@x.dev', 'pw')).rejects.toThrow(/502/);
  });

  it('sends the JWT on authenticated calls', async () => {
    const { studio, fetchMock } = client(() => Response.json({ user }), 'JWT abc');
    await expect(studio.me()).resolves.toEqual(user);
    expect(call(fetchMock).headers.get('Authorization')).toBe('JWT abc');
  });

  it('treats an expired session as signed out', async () => {
    const { studio } = client(() => Response.json({ errors: [] }, { status: 401 }), 'JWT old');
    await expect(studio.me()).resolves.toBeNull();
    await expect(studio.refresh()).resolves.toBeNull();
  });

  it('renames the refreshed token', async () => {
    const { studio, fetchMock } = client(
      () => Response.json({ refreshedToken: 'new', exp: 5, user }),
      'JWT old',
    );
    await expect(studio.refresh()).resolves.toEqual({ token: 'new', exp: 5, user });
    expect(call(fetchMock).url.pathname).toBe('/api/users/refresh-token');
  });

  it('reads the draft of a page in its stored shape (depth 0), and returns null when it cannot', async () => {
    const { studio, fetchMock } = client((url) =>
      url.pathname === '/api/pages/7'
        ? Response.json({ id: 7 })
        : Response.json({ errors: [] }, { status: 404 }),
    );
    await expect(studio.page(7)).resolves.toEqual({ id: 7 });
    const { url } = call(fetchMock);
    expect(url.searchParams.get('draft')).toBe('true');
    expect(url.searchParams.get('depth')).toBe('0');
    await expect(studio.page(8)).resolves.toBeNull();
  });

  it('lists recent pages with only the columns it shows', async () => {
    const { studio, fetchMock } = client(() => Response.json({ docs: [{ id: 1 }], totalDocs: 1 }));
    await expect(studio.recentPages(10)).resolves.toEqual([{ id: 1 }]);
    const { url } = call(fetchMock);
    expect(url.searchParams.get('sort')).toBe('-updatedAt');
    expect(url.searchParams.get('limit')).toBe('10');
    expect(url.searchParams.get('select[path]')).toBe('true');
    expect(url.searchParams.get('draft')).toBe('true');
  });

  it('asks for a preview token and returns null for a page it cannot read', async () => {
    const { studio, fetchMock } = client((_url, init) =>
      JSON.parse(String(init.body)).pageId === 7
        ? Response.json({ token: 't', exp: 1, pageId: 7, siteId: 2, path: '/x' })
        : Response.json({ error: 'Not found' }, { status: 404 }),
    );
    await expect(studio.previewToken(7)).resolves.toMatchObject({ token: 't', siteId: 2 });
    expect(call(fetchMock).url.pathname).toBe('/api/studio/preview-token');
    await expect(studio.previewToken(8)).resolves.toBeNull();
  });
});

describe('saving a draft', () => {
  it('patches only the given fields, as an autosave of the draft', async () => {
    const { studio, fetchMock } = client(() => Response.json({ doc: { id: 7 } }), 'JWT a');
    await expect(studio.saveDraft(7, { name: 'New' })).resolves.toEqual({
      ok: true,
      doc: { id: 7 },
    });
    const { url, init } = call(fetchMock);
    expect(init.method).toBe('PATCH');
    expect(url.pathname).toBe('/api/pages/7');
    expect(url.searchParams.get('draft')).toBe('true');
    expect(url.searchParams.get('autosave')).toBe('true');
    expect(JSON.parse(String(init.body))).toEqual({ name: 'New' });
  });

  it("returns Payload's field errors", async () => {
    const body = {
      errors: [
        {
          name: 'ValidationError',
          message: 'The following field is invalid: Slug',
          data: {
            collection: 'pages',
            errors: [{ label: 'Slug', message: 'Already used.', path: 'slug' }],
          },
        },
      ],
    };
    const { studio } = client(() => Response.json(body, { status: 400 }), 'JWT a');
    await expect(studio.saveDraft(7, { slug: 'x' })).resolves.toEqual({
      ok: false,
      status: 400,
      message: 'The following field is invalid: Slug',
      fieldErrors: [{ path: 'slug', message: 'Already used.' }],
    });
  });

  it('throws when the CMS fails, so the studio retries', async () => {
    const { studio } = client(() => new Response('down', { status: 503 }), 'JWT a');
    await expect(studio.saveDraft(7, {})).rejects.toThrow(/503/);
  });
});

describe('findDocuments', () => {
  it('queries a collection with the fields it needs', async () => {
    const { studio, fetchMock } = client(() => Response.json({ docs: [{ id: 1 }] }), 'JWT a');
    await studio.findDocuments('authors', {
      where: { name: { like: 'jo' } },
      select: ['name'],
      limit: 5,
    });
    const { url } = call(fetchMock);
    expect(url.pathname).toBe('/api/authors');
    expect(url.searchParams.get('where[name][like]')).toBe('jo');
    expect(url.searchParams.get('select[name]')).toBe('true');
    expect(url.searchParams.get('limit')).toBe('5');
  });

  it('refuses a collection name that is not a slug', async () => {
    const { studio } = client(() => Response.json({ docs: [] }), 'JWT a');
    await expect(studio.findDocuments('../users', {})).rejects.toThrow(/Bad collection/);
  });
});

describe('dashboard', () => {
  it("reads the site summary, null when the site is not the editor's", async () => {
    const { studio, fetchMock } = client((url) =>
      url.searchParams.get('site') === '1'
        ? Response.json({ pages: 3 })
        : Response.json({ error: 'Not found' }, { status: 404 }),
    );
    await expect(studio.siteSummary(1)).resolves.toEqual({ pages: 3 });
    expect(call(fetchMock).url.pathname).toBe('/api/studio/site-summary');
    await expect(studio.siteSummary(2)).resolves.toBeNull();
  });

  it("lists a site's activity newest first, or one user's", async () => {
    const { studio, fetchMock } = client(() => Response.json({ docs: [{ id: 1 }] }));
    await expect(studio.activity(4)).resolves.toEqual([{ id: 1 }]);
    let { url } = call(fetchMock);
    expect(url.pathname).toBe('/api/activity');
    expect(url.searchParams.get('where[site][equals]')).toBe('4');
    expect(url.searchParams.get('where[user][equals]')).toBeNull();
    expect(url.searchParams.get('sort')).toBe('-updatedAt');
    await studio.activity(4, { userId: 7, limit: 5 });
    ({ url } = call(fetchMock, 1));
    expect(url.searchParams.get('where[user][equals]')).toBe('7');
    expect(url.searchParams.get('limit')).toBe('5');
  });
});

describe('publishing', () => {
  it('publishes or unpublishes with a plain update (no draft), returning field errors', async () => {
    const { studio, fetchMock } = client((url, init) =>
      JSON.parse(String(init.body))._status === 'published'
        ? Response.json(
            { errors: [{ data: { errors: [{ path: 'title', message: 'Required' }] } }] },
            { status: 400 },
          )
        : Response.json({ doc: { id: 2, _status: 'draft' } }),
    );
    const refused = await studio.setPageStatus(2, 'published');
    expect(refused).toMatchObject({ ok: false, status: 400 });
    const { url, init } = call(fetchMock);
    expect(init.method).toBe('PATCH');
    expect(url.pathname).toBe('/api/pages/2');
    expect(url.searchParams.get('draft')).toBeNull();
    await expect(studio.setPageStatus(2, 'draft')).resolves.toMatchObject({ ok: true });
  });

  it('reads the live page without its draft', async () => {
    const { studio, fetchMock } = client(() => Response.json({ id: 2, _status: 'published' }));
    await expect(studio.livePage(2)).resolves.toMatchObject({ _status: 'published' });
    const { url } = call(fetchMock);
    expect(url.searchParams.get('draft')).toBeNull();
    expect(url.searchParams.get('select[publishedAt]')).toBe('true');
  });

  it("lists one page's activity", async () => {
    const { studio, fetchMock } = client(() => Response.json({ docs: [] }));
    await studio.activity(1, { page: 7, limit: 1 });
    const { url } = call(fetchMock);
    expect(url.searchParams.get('where[docId][equals]')).toBe('7');
    expect(url.searchParams.get('where[docCollection][equals]')).toBe('pages');
  });
});

describe('content list', () => {
  it('asks for a screen, leaving out empty params; null when not found', async () => {
    const { studio, fetchMock } = client((url) =>
      url.searchParams.get('folder') === '/gone'
        ? Response.json({ error: 'Not found' }, { status: 404 })
        : Response.json({ pages: [] }),
    );
    await studio.content(3, { folder: '/a', q: '', status: 'draft', ids: [4, 5], author: null });
    const { url } = call(fetchMock);
    expect(url.pathname).toBe('/api/studio/content');
    expect(Object.fromEntries(url.searchParams)).toEqual({
      site: '3',
      folder: '/a',
      status: 'draft',
      ids: '4,5',
    });
    await expect(studio.content(3, { folder: '/gone' })).resolves.toBeNull();
    await studio.content(3, { all: true });
    expect(call(fetchMock, 2).url.searchParams.get('all')).toBe('1');
  });

  it('posts a bulk action and returns each outcome', async () => {
    const results = [{ collection: 'pages', id: 1, ok: true }];
    const { studio, fetchMock } = client(() => Response.json({ results }));
    await expect(
      studio.contentAction(3, 'move', [{ collection: 'pages', id: 1 }], 9),
    ).resolves.toEqual(results);
    const { url, init } = call(fetchMock);
    expect(url.pathname).toBe('/api/studio/content-action');
    expect(init.method).toBe('POST');
    expect(JSON.parse(String(init.body))).toEqual({
      site: 3,
      action: 'move',
      items: [{ collection: 'pages', id: 1 }],
      folder: 9,
    });
  });
});

describe('sites and favourites', () => {
  it('lists sites by name', async () => {
    const { studio, fetchMock } = client(() => Response.json({ docs: [{ id: 1 }] }), 'JWT a');
    await expect(studio.sites()).resolves.toEqual([{ id: 1 }]);
    expect(call(fetchMock).url.searchParams.get('sort')).toBe('name');
  });

  it('creates a document, and returns refusals with field errors', async () => {
    const ok = client(() => Response.json({ doc: { id: 9 } }), 'JWT a');
    await expect(ok.studio.create('sites', { name: 'X' })).resolves.toEqual({
      ok: true,
      doc: { id: 9 },
    });
    expect(call(ok.fetchMock).init.method).toBe('POST');
    expect(call(ok.fetchMock).url.searchParams.get('draft')).toBeNull();
    await ok.studio.create('pages', { name: 'P' }, { draft: true });
    expect(call(ok.fetchMock, 1).url.searchParams.get('draft')).toBe('true');
    const refused = client(
      () =>
        Response.json(
          {
            errors: [
              { message: 'Invalid', data: { errors: [{ path: 'slug', message: 'Taken' }] } },
            ],
          },
          { status: 400 },
        ),
      'JWT a',
    );
    await expect(refused.studio.create('sites', {})).resolves.toMatchObject({
      ok: false,
      fieldErrors: [{ path: 'slug', message: 'Taken' }],
    });
  });

  it('uploads a file with its data, as Payload takes it, and returns refusals', async () => {
    const ok = client(() => Response.json({ doc: { id: 40, filename: 'logo.png' } }), 'JWT a');
    const file = new Blob(['png-bytes'], { type: 'image/png' });
    await expect(
      ok.studio.uploadMedia(file, 'logo.png', { alt: 'Logo', site: 2 }),
    ).resolves.toEqual({
      ok: true,
      doc: { id: 40, filename: 'logo.png' },
    });
    const { url, init, headers } = call(ok.fetchMock);
    expect(url.pathname).toBe('/api/media');
    expect(init.method).toBe('POST');
    // The browser-style multipart body: fetch sets its own content type with the boundary.
    expect(headers.get('content-type')).toBeNull();
    const form = init.body as FormData;
    expect((form.get('file') as File).name).toBe('logo.png');
    expect(JSON.parse(String(form.get('_payload')))).toEqual({ alt: 'Logo', site: 2 });

    const refused = client(
      () =>
        Response.json(
          {
            errors: [
              { message: 'Invalid', data: { errors: [{ path: 'alt', message: 'Describe it' }] } },
            ],
          },
          { status: 400 },
        ),
      'JWT a',
    );
    await expect(
      refused.studio.uploadMedia(file, 'x.png', { alt: '', site: 2 }),
    ).resolves.toMatchObject({
      ok: false,
      fieldErrors: [{ path: 'alt', message: 'Describe it' }],
    });
  });

  it('saves favourites on the user', async () => {
    const { studio, fetchMock } = client(() => Response.json({ doc: {} }), 'JWT a');
    await studio.saveFavorites(4, { sites: [1], pages: [] });
    const { url, init } = call(fetchMock);
    expect(url.pathname).toBe('/api/users/4');
    expect(init.method).toBe('PATCH');
    expect(JSON.parse(String(init.body))).toEqual({ studioFavorites: { sites: [1], pages: [] } });
  });
});
