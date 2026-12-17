import { describe, expect, it } from 'vitest';

import { previewCollectionOf, signPreviewToken, verifyPreviewToken } from './preview.js';

const SECRET = 'x'.repeat(32);
const NOW = Date.UTC(2026, 11, 6, 12);
const claims = { pageId: 7, siteId: 1, userId: 3, exp: NOW / 1000 + 60 };

describe('preview tokens', () => {
  it('round-trips the claims', async () => {
    const token = await signPreviewToken(SECRET, claims);
    expect(token).toMatch(/^[\w-]+\.[0-9a-f]{64}$/);
    await expect(verifyPreviewToken(SECRET, token, NOW)).resolves.toEqual({ ok: true, claims });
  });

  it('rejects a token signed with another secret', async () => {
    const token = await signPreviewToken('y'.repeat(32), claims);
    await expect(verifyPreviewToken(SECRET, token, NOW)).resolves.toMatchObject({
      ok: false,
      reason: 'bad signature',
    });
  });

  it('rejects changed claims (another page)', async () => {
    const token = await signPreviewToken(SECRET, claims);
    const [, signature] = token.split('.');
    const forged = `${btoa(JSON.stringify({ ...claims, pageId: 8 })).replace(/=+$/, '')}.${signature}`;
    await expect(verifyPreviewToken(SECRET, forged, NOW)).resolves.toMatchObject({ ok: false });
  });

  it('rejects an expired token', async () => {
    const token = await signPreviewToken(SECRET, claims);
    await expect(verifyPreviewToken(SECRET, token, NOW + 61_000)).resolves.toMatchObject({
      ok: false,
      reason: 'token expired',
    });
  });

  it('rejects malformed tokens and claims', async () => {
    for (const token of [undefined, '', 'abc', 'a.b.c']) {
      await expect(verifyPreviewToken(SECRET, token, NOW)).resolves.toMatchObject({ ok: false });
    }
    const bad = await signPreviewToken(SECRET, { ...claims, pageId: -1 });
    await expect(verifyPreviewToken(SECRET, bad, NOW)).resolves.toMatchObject({
      ok: false,
      reason: 'malformed token',
    });
  });

  it('names an author, and refuses any other collection', async () => {
    const author = { ...claims, collection: 'authors' as const };
    const token = await signPreviewToken(SECRET, author);
    const verified = await verifyPreviewToken(SECRET, token, NOW);
    expect(verified).toEqual({ ok: true, claims: author });
    expect(previewCollectionOf(author)).toBe('authors');
    expect(previewCollectionOf(claims)).toBe('pages');
    const other = await signPreviewToken(SECRET, { ...claims, collection: 'users' } as never);
    await expect(verifyPreviewToken(SECRET, other, NOW)).resolves.toMatchObject({ ok: false });
  });
});
