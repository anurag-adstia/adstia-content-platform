import { describe, expect, it, vi } from 'vitest';
import { createCmsClient, HttpError } from './index.js';

const healthy = {
  service: 'cms',
  status: 'ok',
  checks: { database: 'up' },
  version: '0.0.0',
  time: 'now',
};

describe('createCmsClient', () => {
  it('calls the health endpoint with auth and trims trailing slashes', async () => {
    const fetchMock = vi.fn(async () => Response.json(healthy));
    const cms = createCmsClient({
      baseUrl: 'http://cms.test/',
      authorization: 'users API-Key abc',
      fetch: fetchMock,
    });

    await expect(cms.health()).resolves.toEqual(healthy);

    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('http://cms.test/health');
    expect(new Headers(init.headers).get('Authorization')).toBe('users API-Key abc');
  });

  it('throws HttpError with status and body on failure', async () => {
    const cms = createCmsClient({
      baseUrl: 'http://cms.test',
      fetch: async () => new Response('boom', { status: 503 }),
    });
    await expect(cms.health()).rejects.toMatchObject({ status: 503, body: 'boom' });
    await expect(cms.health()).rejects.toBeInstanceOf(HttpError);
  });
});
