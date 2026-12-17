import type { StudioSchema } from '@adstia/sdk';
import type { Payload } from 'payload';
import { beforeAll, describe, expect, it } from 'vitest';

import { buildStudioSchema } from '../lib/studioSchema';
import { makeSite, testPayload } from '../../test/helpers';
import { articleSectionsOf, buildSection } from './lib/ai/build';
import { fillTexts } from './lib/ai/fill';
import { buildAiPage, isWritten, type PageLayout } from './lib/ai/layout';
import { mockContent, mockPlan } from './lib/ai/mock';
import type { AiPageBrief } from './lib/ai/types';
import { newBlock, newRow } from './lib/lists';
import { findField } from './lib/selection';
import { getIn } from './lib/values';

/**
 * New page with AI builds real page sections (studio-ai.md §10): the plan's sections take the
 * place of a starter's sample Content Sections, the rest of the starter stays, and the result
 * is page data Payload publishes.
 */

type Data = Record<string, unknown>;

let payload: Payload;
let site: number;
let schema: StudioSchema;

const brief: AiPageBrief = {
  topic: 'car insurance for new drivers',
  audience: '',
  keywords: [],
  tone: 'Friendly',
  template: 'insurance',
};
const plan = () => mockPlan(brief);
const content = () => mockContent(brief, plan());

/** A sample Content Section, as a starter page has them. */
const sample = (heading: string): Data => {
  const sections = articleSectionsOf(schema);
  if (!sections.ok) throw new Error(sections.reason);
  return buildSection(
    schema,
    sections.value,
    { kind: 'text', heading },
    { id: '', paragraphs: [`${heading} text.`] },
  ).block;
};
const block = (type: string, data: Data = {}): Data => ({ ...newBlock(schema, type)!, ...data });
const group = (rows: Data[]): Data => {
  const groups = findField(schema.blocks.articleBody!.fields, 'groups')!;
  return { ...newRow(schema, groups), contentSection: rows };
};
const types = (rows: unknown) => (rows as Data[]).map((row) => row.blockType);
const headingOf = (row: Data) =>
  (
    (row.content as Data).root as { children: { tag?: string; children: { text: string }[] }[] }
  ).children.find((node) => node.tag === 'h2')?.children[0]?.text;

const layout = (body: Data[] | null, more: Partial<PageLayout> = {}): PageLayout => ({
  body,
  article: true,
  allowedBlocks: [],
  ...more,
});

/** Saved as a published page: full validation. */
const publish = (fields: Data, name: string) =>
  payload.create({
    collection: 'pages',
    data: { ...fields, site, name, template: 'insurance', _status: 'published' } as never,
    overrideAccess: true,
  });

beforeAll(async () => {
  payload = await testPayload();
  site = (await makeSite(payload, 'ai-layout-site')).id;
  schema = buildStudioSchema(payload.config);
});

describe('an AI page in a starter with an Article body', () => {
  it("takes the sample sections' place in the first group that has some, and keeps the rest", async () => {
    const starter = [
      block('hero', { heading: 'Starter heading' }),
      block('articleBody', {
        groups: [
          group([block('sources'), sample('Sample A'), block('carrierCardWrapper'), sample('B')]),
          group([sample('Extra group')]),
        ],
      }),
    ];
    const built = buildAiPage(schema, plan(), content(), layout(starter));
    expect(built.skipped).toEqual([]);
    const body = built.fields.body as Data[];

    expect(body[0]!.heading).toBe(plan().heroHeading);
    const first = getIn(body, '1.groups.0.contentSection') as Data[];
    // Sources stays first, the plan's sections where Sample A was, Carrier Cards after them.
    expect(types(first)).toEqual([
      'sources',
      ...plan().sections.map(() => 'contentSection'),
      'carrierCardWrapper',
    ]);
    expect(first.slice(1, -1).map(headingOf)).toEqual(plan().sections.map((s) => s.heading));
    // The second group is the starter's own.
    expect((getIn(body, '1.groups.1.contentSection') as Data[]).map(headingOf)).toEqual([
      'Extra group',
    ]);
    // New ids throughout: nothing shared with the starter.
    expect(body[0]!.id).not.toBe(starter[0]!.id);
    expect(body[1]!.id).not.toBe(starter[1]!.id);

    await expect(publish(built.fields, 'In article body')).resolves.toBeTruthy();
  });

  it('marks what the plan wrote, so only the starter’s other texts are rewritten', () => {
    const starter = [
      block('hero', { heading: 'Starter heading', subheading: 'Starter sub' }),
      block('articleBody', { groups: [group([sample('Sample A')]), group([sample('Keep me')])] }),
    ];
    const built = buildAiPage(schema, plan(), content(), layout(starter));
    const doc = { ...built.fields, name: plan().name };
    const { texts, targets } = fillTexts(schema, doc);
    const others = texts.filter((text) => !isWritten(targets.get(text.id)!.path, built.written));
    const words = others.map((text) => text.text);
    expect(words).toContain('Keep me');
    expect(words).not.toContain(plan().heroHeading);
    expect(words).not.toContain(plan().name);
    for (const section of plan().sections) expect(words).not.toContain(section.heading);
  });
});

describe('an AI page in a starter without an Article body', () => {
  it('replaces the Content Sections in Page sections, keeping other blocks', async () => {
    const starter = [block('hero'), sample('Sample'), block('sources'), sample('Another')];
    const built = buildAiPage(schema, plan(), content(), layout(starter));
    expect(types(built.fields.body)).toEqual([
      'hero',
      ...plan().sections.map(() => 'contentSection'),
      'sources',
    ]);
    await expect(publish(built.fields, 'In page sections')).resolves.toBeTruthy();
  });

  it('puts the sections right after the Hero when the starter has none', () => {
    const starter = [block('hero'), block('sources')];
    const built = buildAiPage(schema, plan(), content(), layout(starter));
    expect(types(built.fields.body)).toEqual([
      'hero',
      ...plan().sections.map(() => 'contentSection'),
      'sources',
    ]);
    expect(built.written).toContain('body.1');
  });
});

describe('an AI page without a starter', () => {
  it('is a Hero and the sections for a type that is not an article', async () => {
    const built = buildAiPage(schema, plan(), content(), layout(null, { article: false }));
    expect(types(built.fields.body)).toEqual([
      'hero',
      ...plan().sections.map(() => 'contentSection'),
    ]);
    await expect(publish(built.fields, 'No starter')).resolves.toBeTruthy();
  });

  it('says so when the page type allows no Content Sections and no Article body', () => {
    const built = buildAiPage(
      schema,
      plan(),
      content(),
      layout(null, { article: false, allowedBlocks: ['hero', 'sources'] }),
    );
    expect(types(built.fields.body)).toEqual(['hero']);
    expect(built.skipped).toEqual([expect.stringContaining('no place for Content Sections')]);
  });
});
