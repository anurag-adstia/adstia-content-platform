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

  it('reads the draft of a page, one level deep, and returns null when it cannot', async () => {
    const { studio, fetchMock } = client((url) =>
      url.pathname === '/api/pages/7'
        ? Response.json({ id: 7 })
        : Response.json({ errors: [] }, { status: 404 }),
    );
    await expect(studio.page(7)).resolves.toEqual({ id: 7 });
    const { url } = call(fetchMock);
    expect(url.searchParams.get('draft')).toBe('true');
    expect(url.searchParams.get('depth')).toBe('1');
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
