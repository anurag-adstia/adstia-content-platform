import type { StudioSchema } from '@adstia/sdk';
import type { Payload, PayloadRequest } from 'payload';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { buildStudioSchema } from '../lib/studioSchema';
import { makeSite, makeUser, testPayload } from '../../test/helpers';
import type { PageCheck } from './lib/checklist';
import { newBlock, newRow } from './lib/lists';
import { studioAs } from './lib/local';
import { findField } from './lib/selection';

/**
 * The pre-publish checklist (studio-admin.md §32) on real pages: the real schema, Payload's
 * lookups (alt text, linked pages, site paths, redirects, duplicate titles) as the editor.
 */

type Data = Record<string, unknown>;

const asSuper = { overrideAccess: true } as const;
const pngBytes = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
);

let payload: Payload;
let schema: StudioSchema;
let user: PayloadRequest['user'];
let site: number;
const made: { collection: 'pages' | 'media' | 'redirects' | 'site-settings'; id: number }[] = [];
const ids: Record<string, number> = {};

const text = (value: string, format = 0) => ({ type: 'text', text: value, format, version: 1 });
const para = (...children: Data[]) => ({ type: 'paragraph', children, version: 1 });
const heading = (tag: string, value: string) => ({ type: 'heading', tag, children: [text(value)] });
const root = (...children: Data[]) => ({ root: { type: 'root', children, version: 1 } });
const custom = (url: string, words: string) => ({
  type: 'link',
  fields: { linkType: 'custom', url, newTab: false },
  children: [text(words)],
});
const internal = (id: number, words: string) => ({
  type: 'link',
  fields: { linkType: 'internal', doc: { relationTo: 'pages', value: id }, newTab: false },
  children: [text(words)],
});
const block = (type: string, data: Data = {}): Data => ({ ...newBlock(schema, type)!, ...data });
const section = (content: Data | null, more: Data = {}) =>
  block('contentSection', { content, ...more });
const body = (hero: string, sections: Data[], heroData: Data = {}) => {
  const groups = findField(schema.blocks.articleBody!.fields, 'groups')!;
  return [
    block('hero', { heading: hero, ...heroData }),
    block('articleBody', { groups: [{ ...newRow(schema, groups), contentSection: sections }] }),
  ];
};

const makePage = async (name: string, data: Data, status: 'draft' | 'published') => {
  const page = await payload.create({
    collection: 'pages',
    data: { site, name, template: 'insurance', _status: status, ...data } as never,
    draft: status === 'draft',
    ...asSuper,
  });
  made.push({ collection: 'pages', id: page.id });
  return page;
};

const makeMedia = async (name: string, alt: string) => {
  const media = await payload.create({
    collection: 'media',
    data: { site, alt },
    file: { data: pngBytes, mimetype: 'image/png', name, size: pngBytes.length },
    // A legacy image may have no alt text (the migration's exception).
    context: { migration: true },
    ...asSuper,
  });
  made.push({ collection: 'media', id: media.id });
  return media.id;
};

const checksOf = async (id: number) => {
  const checks = await studioAs(payload, user!).pageChecks({ collection: 'pages', id });
  if (!checks) throw new Error('not readable');
  return checks;
};
const find = (checks: PageCheck[], pattern: RegExp) =>
  checks.find((check) => pattern.test(check.message));

beforeAll(async () => {
  payload = await testPayload();
  schema = buildStudioSchema(payload.config);
  site = (await makeSite(payload, 'checklist-site')).id;
  user = await makeUser(payload, 'checklist-editor@example.test', 'member', [
    { site, role: 'editor' },
  ]);
  ids.withAlt = await makeMedia('checklist-with-alt.png', 'A car');
  ids.noAlt = await makeMedia('checklist-no-alt.png', '');
  ids.noAlt2 = await makeMedia('checklist-hero-no-alt.png', '');
  ids.logo = await makeMedia('checklist-logo-no-alt.png', '');
  ids.live = (await makePage('Live target', { slug: 'live-target' }, 'published')).id;
  ids.draft = (await makePage('Draft target', { slug: 'draft-target' }, 'draft')).id;
  await makePage(
    'Same title page',
    { slug: 'same-title', metaTitle: 'A shared SEO title for checking pages' },
    'published',
  );
  const redirect = await payload.create({
    collection: 'redirects',
    data: { site, from: '/old-page', to: '/live-target' } as never,
    ...asSuper,
  });
  made.push({ collection: 'redirects', id: redirect.id });
});

afterAll(async () => {
  for (const { collection, id } of made.reverse()) {
    await payload.delete({ collection, id, ...asSuper }).catch(() => undefined);
  }
  if (user) await payload.delete({ collection: 'users', id: user.id, ...asSuper });
  if (site) await payload.delete({ collection: 'sites', id: site, ...asSuper });
});

describe('the pre-publish checklist', () => {
  it('finds a page’s problems, with where each is and what to select', async () => {
    const livePath = (await payload.findByID({ collection: 'pages', id: ids.live!, ...asSuper }))
      .path as string;
    const faq = block('faq', {
      faqItem: [
        { question: 'Is it required?', answer: root(para(text('Yes.'))) },
        { question: 'How much?', answer: root() },
      ],
    });
    const page = await makePage(
      'Checked page',
      {
        slug: 'checked-page',
        metaTitle: 'A very long SEO title that goes well past what search results show in full',
        preventIndex: true,
        // The last breadcrumb is the page itself: no link, and that is fine.
        breadcrumbs: {
          items: [
            {
              label: 'Live target',
              link: { type: 'reference', reference: { relationTo: 'pages', value: ids.live } },
            },
            { label: 'Checked page', link: { type: 'reference' } },
          ],
        },
        body: body(
          '',
          [
            section(
              root(
                heading('h2', 'Intro'),
                para(
                  internal(ids.draft!, 'draft page'),
                  text(' and '),
                  internal(ids.live!, 'live page'),
                  text(' '),
                  custom(livePath, 'live by address'),
                  custom('/nowhere-at-all', 'missing'),
                  custom('/old-page', 'redirected'),
                  custom('https://checklist-site.test/also-missing', 'own domain'),
                  custom('http://example.com', 'insecure'),
                  custom('www.example.com', 'no scheme'),
                ),
                { type: 'upload', relationTo: 'media', value: ids.noAlt, fields: null },
                { type: 'upload', relationTo: 'media', value: ids.withAlt, fields: null },
                heading('h4', 'Skipped'),
                heading('h1', 'Second H1'),
                { type: 'block', fields: faq, version: 2, format: '' },
              ),
            ),
            section(null),
            section(root(para(text('Some text, TODO finish.'))), { includeTableContent: true }),
          ],
          {
            image: ids.noAlt2,
            // A button with nowhere to go.
            button: [block('button', { ButtonText: 'Get quotes' })],
          },
        ),
      },
      'draft',
    );
    const checks = await checksOf(page.id);
    const messages = checks.map((check) => `${check.level}: ${check.message}`);

    // Problems first, then warnings, then tips.
    const levels = checks.map((check) => check.level);
    expect(levels).toEqual(
      [...levels].sort(
        (a, b) =>
          ['problem', 'warning', 'tip'].indexOf(a) - ['problem', 'warning', 'tip'].indexOf(b),
      ),
    );

    const hero = find(checks, /The Hero has no heading/)!;
    expect(hero).toMatchObject({ level: 'problem', select: 'body.0' });
    expect(hero.where).toMatch(/^Hero/);

    const draftLink = find(
      checks,
      /“draft page” points to “Draft target”, which is not published/,
    )!;
    expect(draftLink.level).toBe('warning');
    expect(draftLink.select).toBe('body.1.groups.0.contentSection.0');
    expect(draftLink.where).toBe('Article body › Content Section “Intro”');
    expect(find(checks, /“live page”/)).toBeUndefined();
    expect(find(checks, /live by address/)).toBeUndefined();
    expect(find(checks, /redirected|\/old-page/)).toBeUndefined();
    expect(find(checks, /“\/nowhere-at-all” is not a page of this site/)?.level).toBe('problem');
    expect(find(checks, /also-missing” is not a page of this site/)?.level).toBe('problem');
    expect(find(checks, /“insecure” uses http:\/\//)?.level).toBe('warning');
    expect(find(checks, /“www\.example\.com” has no https:\/\//)?.level).toBe('problem');

    expect(find(checks, /checklist-no-alt.*has no alt text/)?.level).toBe('warning');
    expect(find(checks, /checklist-with-alt/)).toBeUndefined();
    // A Hero's image is shown with its alt text; the site's own links home are fine.
    expect(find(checks, /checklist-hero-no-alt.*has no alt text/)?.select).toBe('body.0');
    expect(find(checks, /Breadcrumb|“Checked page”|“\/” is not a page/)).toBeUndefined();
    expect(find(checks, /The button “Get quotes” has no page or address/)?.select).toBe(
      'body.0.button.0',
    );

    expect(find(checks, /“Skipped” is an H4 right after an H2/)?.level).toBe('warning');
    expect(find(checks, /“Second H1” is an H1/)?.level).toBe('problem');

    const answer = find(checks, /“How much\?” has no answer/)!;
    expect(answer.level).toBe('problem');
    expect(answer.select).toMatch(
      /^body\.1\.groups\.0\.contentSection\.0\.content#.+\.faqItem\.1$/,
    );
    expect(answer.where).toMatch(/Content Section › FAQ › /);

    expect(find(checks, /An empty Content Section/)?.select).toBe(
      'body.1.groups.0.contentSection.1',
    );
    expect(find(checks, /Ticked for the table of contents, but has no H2/)?.level).toBe('tip');
    expect(find(checks, /placeholder text \(“TODO”\)/)?.level).toBe('problem');

    expect(find(checks, /SEO title is \d+ characters/)).toMatchObject({
      level: 'warning',
      select: null,
      where: 'Page',
    });
    expect(find(checks, /No meta description/)?.level).toBe('warning');
    expect(find(checks, /Hide from search engines/)?.level).toBe('warning');
    expect(find(checks, /No social share image/)?.level).toBe('tip');
    expect(messages.length).toBeGreaterThan(10);
  });

  it('says when another live page has the same SEO title', async () => {
    const page = await makePage(
      'Copy page',
      { slug: 'copy-page', metaTitle: 'A shared SEO title for checking pages' },
      'draft',
    );
    expect(
      find(await checksOf(page.id), /Same SEO title as the page “Same title page”/)?.level,
    ).toBe('warning');
  });

  it('a well-made page has no problems or warnings', async () => {
    const page = await makePage(
      'Good page',
      {
        slug: 'good-page',
        metaTitle: 'Good page: a title of a sensible length here',
        metaDescription:
          'A description of a sensible length, long enough to say what the page is about and short enough to show in full.',
        // An image whose alt text the page does not use (the share image) needs none.
        seoImage: ids.logo,
        body: body('Good page', [
          section(
            root(
              heading('h2', 'First'),
              para(text('Text with '), internal(ids.live!, 'a live link'), text('.')),
              heading('h3', 'Detail'),
              para(text('More.')),
            ),
            { includeTableContent: true },
          ),
        ]),
      },
      'draft',
    );
    const checks = await checksOf(page.id);
    expect(checks.filter((check) => check.level !== 'tip')).toEqual([]);
  });

  it('checks what the page’s structured data needs, as the site works it out', async () => {
    // An insurance page is an article (its template's structured data): it needs an image.
    const page = await makePage(
      'Bare article',
      { slug: 'bare-article', body: body('Bare article', [section(root(para(text('Hi.'))))]) },
      'draft',
    );
    const before = await checksOf(page.id);
    expect(find(before, /An article with no image/)).toMatchObject({
      group: 'structuredData',
      level: 'warning',
      path: 'seoImage',
    });
    expect(find(before, /No author/)?.level).toBe('tip');
    expect(find(before, /no organization name/)).toMatchObject({
      path: '',
      where: 'Site settings',
    });

    // The site names its Organization (live settings), and the Hero has an image.
    const { docs } = await payload.find({
      collection: 'site-settings',
      where: { site: { equals: site } },
      limit: 1,
      ...asSuper,
    });
    const organization = { name: 'Checklist Co' };
    if (docs[0]) {
      await payload.update({
        collection: 'site-settings',
        id: docs[0].id,
        data: { organization, _status: 'published' } as never,
        ...asSuper,
      });
    } else {
      const created = await payload.create({
        collection: 'site-settings',
        data: { site, organization, _status: 'published' } as never,
        ...asSuper,
      });
      made.push({ collection: 'site-settings', id: created.id });
    }
    await payload.update({
      collection: 'pages',
      id: page.id,
      data: {
        body: body('Bare article', [section(root(para(text('Hi.'))))], { image: ids.withAlt }),
      } as never,
      draft: true,
      ...asSuper,
    });
    const after = await checksOf(page.id);
    expect(find(after, /An article with no image/)).toBeUndefined();
    expect(find(after, /no organization name/)).toBeUndefined();

    // A legal page is no article: no image needed.
    const legal = await makePage('Terms', { slug: 'terms-check', template: 'legal' }, 'draft');
    expect(find(await checksOf(legal.id), /An article with no image/)).toBeUndefined();
  });

  it('knows which linked pages are live, gone, or only out of the editor’s reach', async () => {
    // Published, then edited: a newer draft does not take it off the site.
    const edited = await makePage('Edited live', { slug: 'edited-live' }, 'published');
    await payload.update({
      collection: 'pages',
      id: edited.id,
      data: { name: 'Edited live (draft)' },
      draft: true,
      ...asSuper,
    });
    // Published, then unpublished: off the site.
    const pulled = await makePage('Pulled', { slug: 'pulled' }, 'published');
    await payload.update({
      collection: 'pages',
      id: pulled.id,
      data: { _status: 'draft' } as never,
      ...asSuper,
    });
    // A page that was deleted, and one on another site the editor cannot read.
    const removed = await makePage('Removed', { slug: 'removed' }, 'published');
    await payload.delete({ collection: 'pages', id: removed.id, ...asSuper });
    const other = await makeSite(payload, 'checklist-elsewhere');
    const foreign = await payload.create({
      collection: 'pages',
      data: {
        site: other.id,
        name: 'Foreign',
        slug: 'foreign',
        template: 'insurance',
        _status: 'published',
      } as never,
      ...asSuper,
    });
    try {
      const page = await makePage(
        'Linking page',
        {
          slug: 'linking-page',
          body: body('Linking page', [
            section(
              root(
                heading('h2', 'Links'),
                para(
                  internal(edited.id, 'edited'),
                  internal(pulled.id, 'pulled'),
                  internal(removed.id, 'removed'),
                  internal(foreign.id, 'foreign'),
                ),
              ),
            ),
          ]),
        },
        'draft',
      );
      const checks = await checksOf(page.id);
      expect(find(checks, /“edited”/)).toBeUndefined();
      expect(find(checks, /“pulled” points to “Pulled”, which is not published/)?.level).toBe(
        'warning',
      );
      expect(find(checks, /“removed” points to a page that is gone/)?.level).toBe('problem');
      expect(find(checks, /“foreign”/)).toBeUndefined();
    } finally {
      await payload.delete({ collection: 'pages', id: foreign.id, ...asSuper });
      await payload.delete({ collection: 'sites', id: other.id, ...asSuper });
    }
  });

  it('is not given to an editor of another site', async () => {
    const other = await makeSite(payload, 'checklist-other');
    const outsider = await makeUser(payload, 'checklist-outsider@example.test', 'member', [
      { site: other.id, role: 'editor' },
    ]);
    try {
      expect(
        await studioAs(payload, outsider!).pageChecks({ collection: 'pages', id: ids.live! }),
      ).toBeNull();
    } finally {
      await payload.delete({ collection: 'users', id: outsider!.id, ...asSuper });
      await payload.delete({ collection: 'sites', id: other.id, ...asSuper });
    }
  });
});
