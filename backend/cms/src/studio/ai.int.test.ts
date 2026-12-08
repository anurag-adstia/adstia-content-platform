import type { Payload } from 'payload';
import { beforeAll, describe, expect, it } from 'vitest';

import { buildStudioSchema } from '../lib/studioSchema';
import { makeSite, testPayload } from '../../test/helpers';
import { buildArticlePage } from './lib/ai/build';
import { mockContent, mockPlan } from './lib/ai/mock';
import { AI_SECTION_KINDS, type AiPageBrief } from './lib/ai/types';
import { collectRichText, firstDifference, roundTrip } from './lib/richtext/serialize';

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

    const built = buildArticlePage(schema, plan, mockContent(brief(template), plan));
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

    const groups = page.contentSections ?? [];
    expect(groups).toHaveLength(1);
    const blocks = groups[0]!.contentSection ?? [];
    expect(blocks).toHaveLength(plan.sections.length);
    expect(blocks.every((block) => block.blockType === 'contentSection')).toBe(true);
    expect(page.metaTitle).toBe(plan.metaTitle);
    expect(page.heroSection?.heading).toBe(plan.heroHeading);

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
    expect(embedded.flat().sort()).toEqual(['ctaBox', 'faq', 'quickFacts', 'simpleTable']);
  });

  it('writes rich text exactly as Lexical stores it', () => {
    const schema = buildStudioSchema(payload.config);
    const plan = mockPlan(brief(template));
    const built = buildArticlePage(schema, plan, mockContent(brief(template), plan));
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

    const built = buildArticlePage(narrowed, plan, content);
    expect(built.skipped).toEqual([expect.stringContaining('faq')]);
  });
});
