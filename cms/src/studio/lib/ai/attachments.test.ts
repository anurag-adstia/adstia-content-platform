import { describe, expect, it } from 'vitest';

import {
  ATTACHMENT_TTL_SECONDS,
  attachmentKey,
  attachmentStore as storeWith,
  attachmentType,
  type AttachmentRedis,
} from './attachments';
import { withAttachment } from './context';

/** A stand-in Redis that records expiries. */
function fakeRedis() {
  const values = new Map<string, string>();
  const ttl = new Map<string, number>();
  const redis: AttachmentRedis = {
    set: async (key, value, _mode, seconds) => {
      values.set(key, value);
      ttl.set(key, seconds);
    },
    get: async (key) => values.get(key) ?? null,
    expire: async (key, seconds) => {
      ttl.set(key, seconds);
    },
    del: async (key) => {
      values.delete(key);
      ttl.delete(key);
    },
  };
  return { redis, values, ttl };
}

const KEY = attachmentKey('test-secret-test-secret-test-secret');
const attachmentStore = (redis: AttachmentRedis) => storeWith(redis, KEY);

const FILE = {
  user: 7,
  site: 3,
  name: 'rules.pdf',
  pages: 2,
  characters: 40,
  chunks: [{ page: 1, text: 'Senior drivers may get a discount.' }],
};

describe('the attachment store', () => {
  it('keeps the text under a random key, for 2 hours', async () => {
    const { redis, values, ttl } = fakeRedis();
    const saved = await attachmentStore(redis).save(FILE);
    expect(saved.id).toMatch(/^[A-Za-z0-9_-]{22}$/);
    expect([...values.keys()]).toEqual([`ai:file:${saved.id}`]);
    expect(ttl.get(`ai:file:${saved.id}`)).toBe(ATTACHMENT_TTL_SECONDS);
    expect(ATTACHMENT_TTL_SECONDS).toBe(7200);
  });

  it('gives a file only to its user on its site, and each use restarts its time', async () => {
    const { redis, ttl } = fakeRedis();
    const store = attachmentStore(redis);
    const saved = await store.save(FILE);
    ttl.set(`ai:file:${saved.id}`, 5);
    expect(await store.load(saved.id, 7, 3)).toMatchObject({ name: 'rules.pdf' });
    expect(ttl.get(`ai:file:${saved.id}`)).toBe(ATTACHMENT_TTL_SECONDS);
    expect(await store.load(saved.id, 8, 3)).toBeNull();
    expect(await store.load(saved.id, 7, 4)).toBeNull();
    expect(await store.load('../../etc', 7, 3)).toBeNull();
    expect(await store.load(42, 7, 3)).toBeNull();
  });

  it('forgets a file for its user only', async () => {
    const { redis, values } = fakeRedis();
    const store = attachmentStore(redis);
    const saved = await store.save(FILE);
    expect(await store.remove(saved.id, 8)).toBe(false);
    expect(values.size).toBe(1);
    expect(await store.remove(saved.id, 7)).toBe(true);
    expect(values.size).toBe(0);
    expect(await store.load(saved.id, 7, 3)).toBeNull();
  });

  it('keeps the file encrypted, readable only with the same secret and key', async () => {
    const { redis, values } = fakeRedis();
    const saved = await attachmentStore(redis).save(FILE);
    const stored = values.get(`ai:file:${saved.id}`)!;
    expect(stored).toMatch(/^v1\./);
    expect(stored).not.toContain('Senior drivers');
    expect(stored).not.toContain('rules.pdf');

    const other = storeWith(redis, attachmentKey('another-secret-another-secret-another'));
    expect(await other.load(saved.id, 7, 3)).toBeNull();
    expect(await other.remove(saved.id, 7)).toBe(false);

    // Moved to another key, or changed: not read.
    const copy = await attachmentStore(redis).save(FILE);
    values.set(`ai:file:${copy.id}`, stored);
    expect(await attachmentStore(redis).load(copy.id, 7, 3)).toBeNull();
    values.set(`ai:file:${saved.id}`, stored.slice(0, -4) + 'AAAA');
    expect(await attachmentStore(redis).load(saved.id, 7, 3)).toBeNull();
    values.set(`ai:file:${saved.id}`, JSON.stringify(FILE));
    expect(await attachmentStore(redis).load(saved.id, 7, 3)).toBeNull();
  });
});

describe('attachmentType', () => {
  it('takes the MIME type, else the extension', () => {
    expect(attachmentType('a.pdf', 'application/pdf')).toBe('application/pdf');
    expect(attachmentType('notes.md', '')).toBe('text/markdown');
    expect(attachmentType('notes.TXT', 'application/octet-stream')).toBe('text/plain');
    expect(attachmentType('a.docx', 'application/vnd.openxmlformats')).toBeNull();
  });
});

describe('withAttachment', () => {
  const topic = {
    blocks: [
      { kind: 'rules' as const, label: 'Topic: Car', text: 'Say rates vary by state.' },
      {
        kind: 'reference' as const,
        label: 'Document: Guide, page 1',
        source: 'Document: Guide',
        text: 'x'.repeat(3000),
      },
    ],
    used: ['Topic: Car', 'Document: Guide'],
  };

  it('sends the file as reference, before the topic documents', () => {
    const context = withAttachment(topic, FILE, 'senior discount', 60_000);
    expect(context.blocks.map((block) => block.label)).toEqual([
      'Topic: Car',
      'Attached file: rules.pdf, page 1',
      'Document: Guide, page 1',
    ]);
    expect(context.blocks[1]!.kind).toBe('reference');
    expect(context.used).toEqual(['Topic: Car', 'Attached file: rules.pdf', 'Document: Guide']);
  });

  it('leaves the topic documents out first when the budget is short', () => {
    const context = withAttachment(topic, FILE, 'senior discount', 2000);
    expect(context.used).toEqual(['Topic: Car', 'Attached file: rules.pdf']);
  });

  it('works without other knowledge', () => {
    expect(withAttachment(undefined, FILE, 'x', 60_000).used).toEqual(['Attached file: rules.pdf']);
  });
});
