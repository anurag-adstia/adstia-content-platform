import type { Payload, PayloadRequest } from 'payload';
import { beforeAll, describe, expect, it } from 'vitest';

import { buildStudioSchema } from '../lib/studioSchema';
import { makeSite, makeUser, testPayload } from '../../test/helpers';
import { buildAiPage } from './lib/ai/layout';
import { applyFill, fillBatches, fillTexts, tidyFill } from './lib/ai/fill';
import { mockContent, mockPlan } from './lib/ai/mock';
import type { AiPageBrief } from './lib/ai/types';
import { createFromTemplate } from './lib/duplicate';
import { studioAs } from './lib/local';
import { collectRichText, roundTrip } from './lib/richtext/serialize';

/**
 * AI fills a template (studio-ai-knowledge.md §5): every text is rewritten, nothing else is,
 * and the copy is valid page data (it publishes, and its rich text is what Lexical stores).
 */

type User = NonNullable<PayloadRequest['user']>;

let payload: Payload;
let site: number;
let editor: User;
let template: Record<string, unknown>;

const brief: AiPageBrief = {
  topic: 'car insurance for new drivers',
  audience: 'first-time drivers',
  keywords: [],
  tone: 'Friendly',
  template: 'insurance',
};

/** Blocks, rows and their settings, in order: what must not change (ids are renewed). */
const shape = (doc: Record<string, unknown>) =>
  JSON.stringify(doc.body, (key, value) =>
    [
      'text',
      'question',
      'answer',
      'value',
      'id',
      'title',
      'customHeading',
      'customSubheading',
      'label',
      'footnote',
      'Title',
      'heading',
      'subheading',
    ].includes(key)
      ? undefined
      : value,
  );

beforeAll(async () => {
  payload = await testPayload();
  site = (await makeSite(payload, 'fill-site')).id;
  editor = (await makeUser(payload, 'fill-editor@test.dev', 'member', [{ site, role: 'editor' }]))!;
  const schema = buildStudioSchema(payload.config);
  const plan = mockPlan(brief);
  const built = buildAiPage(schema, plan, mockContent(brief, plan), {
    body: null,
    article: true,
    allowedBlocks: [],
  });
  template = (await payload.create({
    collection: 'pages',
    data: {
      ...built.fields,
      site,
      name: 'Car template',
      template: 'insurance',
      isTemplate: true,
      _status: 'published',
    } as never,
    overrideAccess: true,
  })) as unknown as Record<string, unknown>;
});

describe('filling a template', () => {
  it('rewrites fields, headings, paragraphs and block texts, and keeps the layout', async () => {
    const schema = buildStudioSchema(payload.config);
    const { texts, targets } = fillTexts(schema, template);
    const labels = new Set(texts.map((text) => text.label));
    expect(labels).toContain('Paragraph');
    expect(labels).toContain('Heading');
    expect(labels).toContain('Question');

    // A stand-in for the AI: every text in capitals, batch by batch.
    const answers = fillBatches(texts).flatMap((batch) =>
      tidyFill({ texts: batch.map((t) => ({ id: t.id, text: t.text.toUpperCase() })) }, batch),
    );
    const filled = applyFill(schema, template, answers, targets);
    expect(filled.rewritten).toBe(texts.length);

    const result = await createFromTemplate(studioAs(payload, editor), {
      siteId: site,
      from: Number(template.id),
      name: 'Filled page',
      template: 'insurance',
      folder: null,
      data: filled.fields,
    });
    expect(result.ok ? 'ok' : JSON.stringify(result)).toBe('ok');
    if (!result.ok) return;

    const copy = (await payload.findByID({
      collection: 'pages',
      id: result.id,
      draft: true,
      depth: 0,
      overrideAccess: true,
    })) as unknown as Record<string, unknown>;
    expect(copy.name).toBe('Filled page');
    expect(copy.isTemplate).toBe(false);
    expect(copy._status).toBe('draft');
    const heroOf = (doc: Record<string, unknown>) =>
      (doc.body as { blockType: string; heading?: string }[]).find(
        (row) => row.blockType === 'hero',
      )!;
    expect(heroOf(copy).heading).toBe(String(heroOf(template).heading).toUpperCase());
    expect(shape(copy)).toBe(shape(template));
    // Every rich text is still exactly what Lexical stores.
    for (const { where, value } of collectRichText(copy, '')) {
      expect(roundTrip(value), where).toEqual(value);
    }
    // And it publishes (full validation).
    await expect(
      payload.update({
        collection: 'pages',
        id: result.id,
        data: { _status: 'published' } as never,
        overrideAccess: true,
      }),
    ).resolves.toBeTruthy();
  });

  it('leaves texts it got no answer for as the template has them', async () => {
    const schema = buildStudioSchema(payload.config);
    const { texts, targets } = fillTexts(schema, template);
    const first = texts[0]!;
    const filled = applyFill(schema, template, [{ id: first.id, text: 'Only this' }], targets);
    expect(filled.rewritten).toBe(1);
    expect(Object.keys(filled.fields)).toHaveLength(1);
  });
});
