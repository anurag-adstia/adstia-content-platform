import { describe, expect, it } from 'vitest';

import { anchorOf, bodyNodes } from './build';
import { checkBrief, checkPlan, keywordsOf, MAX_SECTIONS } from './input';
import { clip, mockContent, mockPlan, titleCase } from './mock';
import { META_DESCRIPTION_MAX, META_TITLE_MAX, type AiPageBrief } from './types';

const BRIEF: AiPageBrief = {
  topic: 'car insurance for new drivers',
  audience: 'first-time drivers',
  keywords: ['cheap car insurance'],
  tone: 'Friendly',
  template: 'insurance',
};

describe('the mock AI', () => {
  it('plans the same page for the same brief, within the SEO lengths', () => {
    const plan = mockPlan(BRIEF);
    expect(mockPlan(BRIEF)).toEqual(plan);
    expect(plan.metaTitle.length).toBeLessThanOrEqual(META_TITLE_MAX);
    expect(plan.metaDescription.length).toBeLessThanOrEqual(META_DESCRIPTION_MAX);
    expect(new Set(plan.sections.map((section) => section.id)).size).toBe(plan.sections.length);
  });

  it('writes each planned section, with the part its kind needs', () => {
    const plan = mockPlan(BRIEF);
    const content = mockContent(BRIEF, plan);
    expect(content.sections.map((section) => section.id)).toEqual(
      plan.sections.map((section) => section.id),
    );
    for (const [index, section] of content.sections.entries()) {
      const kind = plan.sections[index]!.kind;
      if (kind === 'faq') expect(section.faq?.length).toBeGreaterThan(0);
      if (kind === 'table') expect(section.table?.rows.length).toBeGreaterThan(0);
      if (kind === 'quickFacts') expect(section.quickFacts?.items.length).toBeGreaterThan(0);
      if (kind === 'cta') expect(section.cta?.heading).toBeTruthy();
    }
  });
});

describe('clip and anchors', () => {
  it('cuts at a word, without trailing punctuation', () => {
    expect(clip('Car Insurance: A Guide, For You', 22)).toBe('Car Insurance: A Guide');
    expect(clip('short', 60)).toBe('short');
  });

  it('title-cases topics, keeping small words low but never the first', () => {
    expect(titleCase('car insurance for teen drivers')).toBe('Car Insurance for Teen Drivers');
    expect(titleCase('the cost of SR-22 in TX')).toBe('The Cost of SR-22 in TX');
  });

  it('makes table-of-contents anchors from headings', () => {
    expect(anchorOf('How to Save on Car Insurance?')).toBe('how-to-save-on-car-insurance');
    expect(anchorOf('  Costs — Compared  ')).toBe('costs-compared');
  });
});

describe('checking what the browser sends', () => {
  it('accepts a brief, splitting and de-duplicating keywords', () => {
    const checked = checkBrief({ ...BRIEF, keywords: 'A, b ,, a', tone: 'Nonsense' });
    expect(checked).toEqual({
      ok: true,
      value: { ...BRIEF, keywords: ['a', 'b'], tone: 'Friendly', guide: null },
    });
    expect(checkBrief({ ...BRIEF, guide: 7 })).toMatchObject({ value: { guide: 7 } });
    expect(checkBrief({ ...BRIEF, guide: '7' })).toMatchObject({ value: { guide: null } });
    expect(keywordsOf(Array.from({ length: 20 }, (_, i) => `k${i}`))).toHaveLength(10);
  });

  it('refuses a brief without a topic or for a content type AI cannot draft', () => {
    expect(checkBrief({ ...BRIEF, topic: ' ' }).ok).toBe(false);
    expect(checkBrief({ ...BRIEF, template: 'home' }).ok).toBe(false);
    expect(checkBrief(null).ok).toBe(false);
  });

  it('accepts a reviewed plan and refuses broken ones', () => {
    const plan = mockPlan(BRIEF);
    expect(checkPlan(plan)).toEqual({ ok: true, value: plan });
    expect(checkPlan({ ...plan, name: '' }).ok).toBe(false);
    expect(checkPlan({ ...plan, sections: [] }).ok).toBe(false);
    const tooMany = Array.from({ length: MAX_SECTIONS + 1 }, (_, i) => ({
      ...plan.sections[0]!,
      id: `x${i}`,
    }));
    expect(checkPlan({ ...plan, sections: tooMany }).ok).toBe(false);
    const twice = [plan.sections[0]!, plan.sections[0]!];
    expect(checkPlan({ ...plan, sections: twice }).ok).toBe(false);
    const unknownKind = [{ ...plan.sections[0]!, kind: 'video' }];
    expect(checkPlan({ ...plan, sections: unknownKind })).toMatchObject({
      ok: true,
      value: { sections: [{ kind: 'text' }] },
    });
  });
});

describe('structure in a section', () => {
  it('makes real lists and sub-headings from the paragraphs', () => {
    const nodes = bodyNodes([
      'Intro.',
      '### Before you buy',
      '- One',
      '• Two',
      '1. First',
      '2) Second',
      'After.',
    ]) as {
      type: string;
      tag?: string;
      listType?: string;
      children: { children: { text: string }[] }[];
    }[];
    expect(nodes.map((node) => [node.type, node.tag ?? '', node.listType ?? ''])).toEqual([
      ['paragraph', '', ''],
      ['heading', 'h3', ''],
      ['list', 'ul', 'bullet'],
      ['list', 'ol', 'number'],
      ['paragraph', '', ''],
    ]);
    expect(nodes[2]!.children.map((item) => item.children[0]!.text)).toEqual(['One', 'Two']);
    expect(nodes[3]!.children.map((item) => item.children[0]!.text)).toEqual(['First', 'Second']);
  });
});
