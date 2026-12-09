import type { Payload, PayloadRequest } from 'payload';
import { beforeAll, describe, expect, it } from 'vitest';

import { makeSite, makeUser, testPayload } from '../../test/helpers';
import { makePdf } from '../../test/pdf';
import { attachFile } from '../endpoints/aiFiles';
import { attachmentKey, attachmentStore, type AttachmentRedis } from './lib/ai/attachments';

/** Files attached in the AI tab (studio-ai-attachments.md): read, checked, kept per user. */

type User = NonNullable<PayloadRequest['user']>;

const values = new Map<string, string>();
const redis: AttachmentRedis = {
  set: async (key, value) => void values.set(key, value),
  get: async (key) => values.get(key) ?? null,
  expire: async () => 1,
  del: async (key) => void values.delete(key),
};
const store = attachmentStore(redis, attachmentKey('integration-test-secret-integration-test'));

let payload: Payload;
let site: number;
let editor: User;
let outsider: User;

beforeAll(async () => {
  payload = await testPayload();
  site = (await makeSite(payload, 'aifiles-site')).id;
  const other = (await makeSite(payload, 'aifiles-other')).id;
  editor = (await makeUser(payload, 'aifiles-editor@test.dev', 'member', [
    { site, role: 'editor' },
  ]))!;
  outsider = (await makeUser(payload, 'aifiles-outsider@test.dev', 'member', [
    { site: other, role: 'site-admin' },
  ]))!;
});

const pdf = (name: string, pages: string[]) =>
  new File([new Uint8Array(makePdf(pages))], name, { type: 'application/pdf' });

describe('attaching a file in the AI tab', () => {
  it('reads a PDF and keeps only its text, for the user and site', async () => {
    const outcome = await attachFile(store, payload, editor, {
      file: pdf('senior.pdf', ['Drivers over 55 may get a 10 percent discount after a course.']),
      site,
    });
    expect(outcome).toMatchObject({ ok: true, file: { name: 'senior.pdf', pages: 1 } });
    if (!outcome.ok) return;
    const kept = await store.load(outcome.file.id, Number(editor.id), site);
    expect(kept?.chunks[0]?.text).toContain('10 percent discount');
    expect(JSON.stringify(kept)).not.toContain('%PDF');
    expect(await store.load(outcome.file.id, Number(outsider.id), site)).toBeNull();
  });

  it('takes .md files without a MIME type', async () => {
    const md = new File(
      ['# Seniors\n\nAsk your insurer about a mature driver discount after a safety course.'],
      'notes.md',
    );
    expect(await attachFile(store, payload, editor, { file: md, site })).toMatchObject({
      ok: true,
    });
  });

  it('refuses other sites, other types, scanned and empty files', async () => {
    const text = new File(['Some text that is long enough to keep around.'], 'a.txt', {
      type: 'text/plain',
    });
    expect(await attachFile(store, payload, outsider, { file: text, site })).toMatchObject({
      ok: false,
      status: 404,
    });
    expect(await attachFile(store, payload, editor, { file: text, site: null })).toMatchObject({
      ok: false,
      status: 404,
    });
    const word = new File(['x'], 'a.docx', {
      type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    });
    expect(await attachFile(store, payload, editor, { file: word, site })).toMatchObject({
      ok: false,
      status: 415,
    });
    expect(
      await attachFile(store, payload, editor, { file: pdf('scan.pdf', ['']), site }),
    ).toMatchObject({ ok: false, status: 422 });
    expect(
      await attachFile(store, payload, editor, { file: new File([], 'e.txt'), site }),
    ).toMatchObject({ ok: false, status: 400 });
    expect(await attachFile(store, payload, editor, { file: 'not a file', site })).toMatchObject({
      ok: false,
      status: 400,
    });
  });
});
