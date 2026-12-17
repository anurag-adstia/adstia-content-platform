import type { Payload, PayloadRequest } from 'payload';
import { beforeAll, describe, expect, it } from 'vitest';

import { makeSite, makeUser, testPayload } from '../../test/helpers';
import { aiContextFor, aiContextForDoc, siteKnowledge } from './lib/ai/knowledge-server';
import { studioAs } from './lib/local';

/**
 * AI knowledge (studio-ai-knowledge.md §3, §4): who may change topic guides, and what context a
 * request gets from the site's writing guide, its topics and its folders.
 */

type User = NonNullable<PayloadRequest['user']>;

let payload: Payload;
let site: number;
let other: number;
let admin: User;
let editor: User;
let outsider: User;
let carFolder: number;
let costFolder: number;

beforeAll(async () => {
  payload = await testPayload();
  site = (await makeSite(payload, 'knowledge-site')).id;
  other = (await makeSite(payload, 'knowledge-other')).id;
  admin = (await makeUser(payload, 'knowledge-admin@test.dev', 'member', [
    { site, role: 'site-admin' },
  ]))!;
  editor = (await makeUser(payload, 'knowledge-editor@test.dev', 'member', [
    { site, role: 'editor' },
  ]))!;
  outsider = (await makeUser(payload, 'knowledge-outsider@test.dev', 'member', [
    { site: other, role: 'site-admin' },
  ]))!;
  const folder = (name: string, slug: string, parent?: number) =>
    payload.create({
      collection: 'folders',
      data: { site, name, slug, parent } as never,
      overrideAccess: true,
    });
  carFolder = (await folder('Car Insurance', 'car-insurance')).id;
  costFolder = (await folder('Cost', 'cost', carFolder)).id;

  // The site's writing guide, published.
  const { docs } = await payload.find({
    collection: 'site-settings',
    where: { site: { equals: site } },
    limit: 1,
    overrideAccess: true,
  });
  const settings = docs[0]
    ? docs[0].id
    : (
        await payload.create({
          collection: 'site-settings',
          data: { site } as never,
          overrideAccess: true,
        })
      ).id;
  await payload.update({
    collection: 'site-settings',
    id: settings,
    data: { ai: { writingGuide: 'Brand: Knowledge Co.' }, _status: 'published' } as never,
    overrideAccess: true,
  });
});

describe('topic guides', () => {
  it('site-admins create, change and delete them; editors and other sites cannot', async () => {
    const created = await studioAs(payload, admin).saveAiGuide(site, null, {
      name: 'Temp',
      instructions: 'x',
      folders: [],
    });
    expect(created.ok).toBe(true);
    if (!created.ok) return;

    expect((await studioAs(payload, editor).saveAiGuide(site, null, { name: 'No' })).ok).toBe(
      false,
    );
    expect(
      (await studioAs(payload, editor).saveAiGuide(site, created.doc.id, { name: 'No' })).ok,
    ).toBe(false);
    expect((await studioAs(payload, outsider).deleteAiGuide(created.doc.id)).ok).toBe(false);
    expect((await studioAs(payload, admin).deleteAiGuide(created.doc.id)).ok).toBe(true);
  });

  it('cannot link another site’s folders', async () => {
    const foreign = await payload.create({
      collection: 'folders',
      data: { site: other, name: 'Theirs', slug: 'theirs' } as never,
      overrideAccess: true,
    });
    const result = await studioAs(payload, admin).saveAiGuide(site, null, {
      name: 'Bad',
      folders: [foreign.id],
    });
    expect(result.ok).toBe(false);
  });
});

describe('the context of a request', () => {
  let car: number;

  beforeAll(async () => {
    const result = await studioAs(payload, admin).saveAiGuide(site, null, {
      name: 'Car insurance',
      instructions: 'Say rates vary by state.',
      folders: [carFolder],
    });
    if (!result.ok) throw new Error(result.message);
    car = result.doc.id;
  });

  it('editors read the site’s knowledge', async () => {
    const knowledge = await siteKnowledge(studioAs(payload, editor), site);
    expect(knowledge.writingGuide).toBe('Brand: Knowledge Co.');
    expect(knowledge.guides.find((guide) => guide.id === car)?.folders).toEqual([carFolder]);
  });

  it('a page in a sub-folder gets the site guide and the parent folder’s topic', async () => {
    const context = await aiContextFor(studioAs(payload, editor), site, { folder: costFolder });
    expect(context.used).toEqual(['Site writing guide', 'Topic: Car insurance']);
    expect(context.blocks[1]!.text).toBe('Say rates vary by state.');
  });

  it('an open page’s own topic and folder are read for ✨ and the AI tab', async () => {
    const health = await studioAs(payload, admin).saveAiGuide(site, null, {
      name: 'Health',
      instructions: 'Mention open enrollment.',
    });
    if (!health.ok) throw new Error(health.message);
    const page = await payload.create({
      collection: 'pages',
      data: {
        site,
        name: 'Topic page',
        slug: 'topic-page',
        template: 'insurance',
        folder: costFolder,
        aiGuide: health.doc.id,
      } as never,
      draft: true,
      overrideAccess: true,
    });
    const cms = studioAs(payload, editor);
    expect((await aiContextForDoc(cms, { collection: 'pages', id: page.id }))?.used).toEqual([
      'Site writing guide',
      'Topic: Health',
    ]);
    // Unreadable or bogus documents give no context rather than failing.
    expect(await aiContextForDoc(cms, { collection: 'pages', id: 999_999 })).toBeUndefined();
    expect(
      await aiContextForDoc(studioAs(payload, outsider), { collection: 'pages', id: page.id }),
    ).toBeUndefined();
  });

  it('other sites’ members get nothing from this site', async () => {
    const context = await aiContextFor(studioAs(payload, outsider), site, { folder: carFolder });
    expect(context.blocks).toEqual([]);
  });
});

describe('example pages (§4.3)', () => {
  let guide: number;
  let example: number;
  let second: number;

  beforeAll(async () => {
    const page = (name: string, slug: string, heading: string) =>
      payload.create({
        collection: 'pages',
        data: {
          site,
          name,
          slug,
          template: 'insurance',
          folder: carFolder,
          heroSection: { heading, subheading: 'A sentence for readers about this page.' },
        } as never,
        draft: true,
        overrideAccess: true,
      });
    example = (await page('Best example', 'best-example', 'How we explain car insurance')).id;
    second = (await page('Another page', 'another-page', 'Another heading here')).id;
    const result = await studioAs(payload, admin).saveAiGuide(site, null, {
      name: 'Car examples',
      instructions: 'Use examples.',
      examples: [example],
    });
    if (!result.ok) throw new Error(result.message);
    guide = result.doc.id;
  });

  it('a topic holds at most three, of its own site', async () => {
    const cms = studioAs(payload, admin);
    expect((await cms.saveAiGuide(site, guide, { examples: [1, 2, 3, 4] })).ok).toBe(false);
    const foreign = await payload.create({
      collection: 'pages',
      data: { site: other, name: 'Theirs', slug: 'theirs-page', template: 'insurance' } as never,
      draft: true,
      overrideAccess: true,
    });
    expect((await cms.saveAiGuide(site, guide, { examples: [foreign.id] })).ok).toBe(false);
  });

  it('are sent as reference for a new page, as text', async () => {
    const context = await aiContextFor(
      studioAs(payload, editor),
      site,
      { guide },
      { examples: true },
    );
    expect(context.used).toEqual([
      'Site writing guide',
      'Topic: Car examples',
      'Example page: Best example',
    ]);
    const block = context.blocks.find((b) => b.kind === 'reference')!;
    expect(block.text).toContain('## How we explain car insurance');
    expect(block.text).not.toContain('best-example');
  });

  it('go with the AI tab but not ✨, and a page is no example of itself', async () => {
    const cms = studioAs(payload, editor);
    await payload.update({
      collection: 'pages',
      id: second,
      data: { aiGuide: guide } as never,
      draft: true,
      overrideAccess: true,
    });
    const tab = await aiContextForDoc(cms, { collection: 'pages', id: second }, { examples: true });
    expect(tab?.used).toContain('Example page: Best example');
    const assist = await aiContextForDoc(cms, { collection: 'pages', id: second });
    expect(assist?.used).not.toContain('Example page: Best example');

    await payload.update({
      collection: 'pages',
      id: example,
      data: { aiGuide: guide } as never,
      draft: true,
      overrideAccess: true,
    });
    const self = await aiContextForDoc(
      cms,
      { collection: 'pages', id: example },
      { examples: true },
    );
    expect(self?.used).toEqual(['Site writing guide', 'Topic: Car examples']);
  });
});
