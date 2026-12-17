import type { Payload } from 'payload';
import { beforeAll, describe, expect, it } from 'vitest';

import { buildStudioSchema } from '../lib/studioSchema';
import { makeSite, testPayload } from '../../test/helpers';
import { buildAiPage } from './lib/ai/layout';
import { planApply } from './lib/ai/apply';
import { collectTexts, sectionPlaceOf, tidyEdit } from './lib/ai/edit';
import { mockEdit } from './lib/ai/mock-edit';
import { mockContent, mockPlan } from './lib/ai/mock';
import { AI_SECTION_KINDS, type AiPageBrief } from './lib/ai/types';
import { collectRichText, firstDifference, roundTrip } from './lib/richtext/serialize';
import { setIn } from './lib/values';

/**
 * New page with AI (docs/architecture/studio-ai.md §8): what the builder makes from a plan is
 * real page data. Payload saves it as published (full validation), and every rich-text value is
 * exactly what the Lexical editor itself would store.
 */

let payload: Payload;
let site: number;

beforeAll(async () => {
  payload = await testPayload();
  site = (await makeSite(payload, 'ai-site')).id;
});

/** The default layout of an article type: what a page without a starter gets. */
const ARTICLE = { body: null, article: true, allowedBlocks: [] };
type Row = { blockType: string; heading?: string; groups?: { contentSection: Row[] }[] } & Record<
  string,
  unknown
>;
/** The Content Sections in the page's Article body (its first group). */
const sectionsIn = (fields: Record<string, unknown>) =>
  (fields.body as Row[]).find((row) => row.blockType === 'articleBody')!.groups![0]!.contentSection;

const brief = (template: AiPageBrief['template']): AiPageBrief => ({
  topic: template === 'carrier' ? 'Acme Auto Insurance' : 'car insurance for new drivers',
  audience: 'first-time drivers',
  keywords: ['cheap car insurance'],
  tone: 'Friendly',
  template,
});

describe.each(['insurance', 'carrier'] as const)('an AI draft for a %s page', (template) => {
  it('uses every section kind, places everything, and saves as a published page', async () => {
    const schema = buildStudioSchema(payload.config);
    const plan = mockPlan(brief(template));
    expect(new Set(plan.sections.map((section) => section.kind))).toEqual(
      new Set(AI_SECTION_KINDS),
    );

    const built = buildAiPage(schema, plan, mockContent(brief(template), plan), ARTICLE);
    expect(built.skipped).toEqual([]);

    const page = await payload.create({
      collection: 'pages',
      data: {
        ...built.fields,
        site,
        name: plan.name,
        template,
        _status: 'published',
      } as never,
      overrideAccess: true,
    });

    // A Hero, then one Article body group holding every section (as the old fields rendered).
    const body = page.body as unknown as Row[];
    expect(body.map((row) => row.blockType)).toEqual(['hero', 'articleBody']);
    expect(body[0]!.heading).toBe(plan.heroHeading);
    const blocks = sectionsIn(page as unknown as Record<string, unknown>) as unknown as {
      blockType: string;
      content?: { root: { children: unknown[] } };
    }[];
    expect(blocks).toHaveLength(plan.sections.length);
    expect(blocks.every((block) => block.blockType === 'contentSection')).toBe(true);
    expect(page.metaTitle).toBe(plan.metaTitle);

    // Each kind's block sits in its section's text.
    const embedded = blocks.map((block) =>
      block.blockType === 'contentSection'
        ? (
            (block.content?.root.children ?? []) as {
              type: string;
              fields?: { blockType?: string };
            }[]
          )
            .filter((node) => node.type === 'block')
            .map((node) => node.fields?.blockType)
        : [],
    );
    expect(embedded.flat().sort()).toEqual([
      'accordian',
      'chartBarHorizontal',
      'ctaBox',
      'faq',
      'illustratedCard',
      'quickFacts',
      'simpleTable',
    ]);

    // Cards look like cards on the site: a layout and a colour are set.
    const cards = blocks
      .flatMap((block) =>
        block.blockType === 'contentSection'
          ? ((block.content?.root.children ?? []) as { fields?: Record<string, unknown> }[])
          : [],
      )
      .find((node) => node.fields?.blockType === 'illustratedCard');
    expect(cards?.fields).toMatchObject({ cardLayout: 'grid', cardColor: 'medium' });
  });

  it('writes rich text exactly as Lexical stores it', () => {
    const schema = buildStudioSchema(payload.config);
    const plan = mockPlan(brief(template));
    const built = buildAiPage(schema, plan, mockContent(brief(template), plan), ARTICLE);
    const texts = collectRichText(built.fields, 'page');
    expect(texts.length).toBeGreaterThan(plan.sections.length);
    for (const { where, value } of texts) {
      expect(firstDifference(value, roundTrip(value)), where).toBeNull();
    }
  });
});

describe('an AI draft when the schema does not allow a block', () => {
  it('leaves that block out and says so', () => {
    const schema = buildStudioSchema(payload.config);
    const plan = mockPlan(brief('insurance'));
    const content = mockContent(brief('insurance'), plan);
    const narrowed = structuredClone(schema);
    const rich = narrowed.blocks.contentSection!.fields.find((field) => field.name === 'content');
    rich!.blocks = (rich!.blocks ?? []).filter((slug) => slug !== 'faq');

    const built = buildAiPage(narrowed, plan, content, ARTICLE);
    expect(built.skipped).toEqual([expect.stringContaining('faq')]);
  });
});

describe('the AI tab on a real page', () => {
  it('applies text, heading and section changes that Payload saves as published', () => {
    const schema = buildStudioSchema(payload.config);
    const plan = mockPlan(brief('insurance'));
    const built = buildAiPage(schema, plan, mockContent(brief('insurance'), plan), ARTICLE);
    const doc: Record<string, unknown> = {
      ...built.fields,
      name: plan.name,
      template: 'insurance',
    };

    const { texts, targets } = collectTexts(schema, doc, null, 'pages');
    // The section headings (H2 in rich text) are offered, as are the SEO fields.
    expect(texts.filter((text) => text.heading).map((text) => text.text)).toEqual(
      expect.arrayContaining(plan.sections.map((section) => section.heading)),
    );
    expect(texts.map((text) => text.label)).toEqual(
      expect.arrayContaining(['Meta Title', 'Meta Description']),
    );

    const answer = mockEdit({
      instruction: 'Add an FAQ section and shorten all headings',
      scope: 'Whole page',
      page: { name: plan.name, type: 'Insurance guide', heading: '', description: '' },
      texts,
      canAddSections: true,
    });
    const { changes } = tidyEdit(answer, {
      instruction: 'x',
      scope: 'Whole page',
      page: { name: '', type: '', heading: '', description: '' },
      texts,
      canAddSections: true,
    });
    expect(changes.some((change) => change.kind === 'section')).toBe(true);
    expect(changes.some((change) => change.kind === 'text')).toBe(true);

    const result = planApply(schema, doc, changes, targets, sectionPlaceOf(doc, null));
    expect(result.stale).toBe(0);
    expect(result.skipped).toEqual([]);
    expect(result.applied).toBe(changes.length);
    let next = doc;
    for (const step of result.steps) {
      next = setIn(
        next,
        step.kind === 'set' ? step.path : step.listPath,
        step.kind === 'set' ? step.value : step.list,
      );
    }
    const sections = sectionsIn(next);
    expect(sections).toHaveLength(plan.sections.length + 1);
    expect(result.firstSection).toBe(`body.1.groups.0.contentSection.${plan.sections.length}`);

    for (const { where, value } of collectRichText(next, 'page')) {
      expect(firstDifference(value, roundTrip(value)), where).toBeNull();
    }
    return payload
      .create({
        collection: 'pages',
        data: { ...next, name: 'AI tab page', site, _status: 'published' } as never,
        overrideAccess: true,
      })
      .then((page) =>
        expect(sectionsIn(page as unknown as Record<string, unknown>)).toHaveLength(
          sections.length,
        ),
      );
  });
});
