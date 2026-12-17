import { describe, expect, it, vi } from 'vitest';

import { createRevalidateClient, SIGNATURE_HEADER, signBody, verifyBody } from './revalidate.js';

const secret = 'a'.repeat(32);
const body = JSON.stringify({ tags: ['site:1'] });

describe('revalidate signatures', () => {
  it('accepts a fresh signature of the same body', async () => {
    const header = await signBody(secret, body);
    await expect(verifyBody(secret, body, header)).resolves.toEqual({ ok: true });
  });

  it('rejects another body, another secret, a missing or malformed header', async () => {
    const header = await signBody(secret, body);
    expect(await verifyBody(secret, '{"tags":[]}', header)).toMatchObject({ ok: false });
    expect(await verifyBody('b'.repeat(32), body, header)).toMatchObject({ ok: false });
    expect(await verifyBody(secret, body, null)).toEqual({
      ok: false,
      reason: 'missing signature',
    });
    expect(await verifyBody(secret, body, 'nonsense')).toEqual({
      ok: false,
      reason: 'malformed signature',
    });
  });

  it('rejects signatures older than five minutes (replays)', async () => {
    const signedAt = Date.parse('2026-01-01T00:00:00Z');
    const header = await signBody(secret, body, signedAt);
    expect(await verifyBody(secret, body, header, signedAt + 4 * 60_000)).toEqual({ ok: true });
    expect(await verifyBody(secret, body, header, signedAt + 6 * 60_000)).toEqual({
      ok: false,
      reason: 'signature expired',
    });
  });

  it('posts a signed JSON body and throws on failure', async () => {
    const fetchMock = vi.fn(async (_url: string | URL | Request, _init?: RequestInit) =>
      Response.json({ ok: true }),
    );
    const client = createRevalidateClient({
      url: 'http://web.test/api/revalidate',
      secret,
      fetch: fetchMock,
    });
    await client.revalidate({ tags: ['site:1'] });
    const init = fetchMock.mock.calls[0]?.[1] as RequestInit;
    const headers = new Headers(init.headers);
    expect(await verifyBody(secret, String(init.body), headers.get(SIGNATURE_HEADER))).toEqual({
      ok: true,
    });

    const failing = createRevalidateClient({
      url: 'http://web.test/api/revalidate',
      secret,
      fetch: async () => new Response('nope', { status: 401 }),
    });
    await expect(failing.revalidate({ tags: [] })).rejects.toThrow(/401/);
  });
});
