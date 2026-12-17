import { SIGNATURE_HEADER, signBody } from '@adstia/sdk';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const revalidateTag = vi.fn();
const revalidatePath = vi.fn();
vi.mock('next/cache', () => ({ revalidateTag, revalidatePath }));

const { POST } = await import('@/app/api/revalidate/route');
const { remember } = await import('@/lib/memo');

const secret = 's'.repeat(32);

const call = async (body: unknown, header?: string | null) => {
  const raw = JSON.stringify(body);
  const signature = header === undefined ? await signBody(secret, raw) : header;
  return POST(
    new Request('http://web.test/api/revalidate', {
      method: 'POST',
      body: raw,
      headers: signature ? { [SIGNATURE_HEADER]: signature } : {},
    }) as never,
  );
};

beforeEach(() => vi.stubEnv('REVALIDATE_SECRET', secret));
afterEach(() => {
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

describe('POST /api/revalidate', () => {
  it('expires every tag now and clears the proxy memory', async () => {
    let loads = 0;
    const load = async () => ++loads;
    await remember('redirects:1', 60, load);
    await remember('site-host:a.test', 60, load);

    const response = await call({ tags: ['site:1', 'redirects:1', 'sites'], paths: ['/x'] });
    expect(response.status).toBe(200);
    expect(revalidateTag.mock.calls).toEqual([
      ['site:1', { expire: 0 }],
      ['redirects:1', { expire: 0 }],
      ['sites', { expire: 0 }],
    ]);
    expect(revalidatePath).toHaveBeenCalledWith('/x');

    // Both memo entries were dropped, so they load again.
    await remember('redirects:1', 60, load);
    await remember('site-host:a.test', 60, load);
    expect(loads).toBe(4);
  });

  it('rejects unsigned, wrongly signed and malformed requests', async () => {
    expect((await call({ tags: [] }, null)).status).toBe(401);
    expect((await call({ tags: [] }, await signBody('x'.repeat(32), '{}'))).status).toBe(401);
    expect((await call({ tags: 'site:1' })).status).toBe(400);
    expect(revalidateTag).not.toHaveBeenCalled();
  });

  it('is disabled without a secret', async () => {
    vi.stubEnv('REVALIDATE_SECRET', '');
    expect((await call({ tags: [] })).status).toBe(503);
  });
});
