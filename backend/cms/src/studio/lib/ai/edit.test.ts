import type { StudioField, StudioSchema } from '@adstia/sdk';
import { describe, expect, it } from 'vitest';

import { isHeadingField } from './assist';
import { planApply } from './apply';
import { richTextOf, textNode } from './build';
import {
  checkEdit,
  collectTexts,
  MAX_CHANGES,
  richHeadings,
  sectionPlaceOf,
  tidyEdit,
  withHeadingText,
} from './edit';
import { richTextTableData, tableDataRichText } from '@/blocks/tableContent';

import { mockEdit } from './mock-edit';
import { barNumber, type AiPageEditRequest } from './types';

const heading = (...children: Record<string, unknown>[]) => ({
  type: 'heading',
  tag: 'h2',
  children,
});
const link = { type: 'link', children: [textNode('a link')] };
const bold = { ...textNode('Costs Compared'), format: 1 };

const RICH = richTextOf([
  heading(bold),
  { type: 'paragraph', children: [textNode('Body')] },
  heading(textNode('See '), link),
]);

const text = (name: string): StudioField => ({ type: 'text', name });

const SCHEMA = {
  version: '1',
  pages: [
    text('name'),
    text('metaTitle'),
    { type: 'group', name: 'heroSection', fields: [text('heading'), text('ctaUrl')] },
    {
      type: 'array',
      name: 'contentSections',
      fields: [{ type: 'blocks', name: 'contentSection', blocks: ['contentSection'] }],
    },
  ],
  authors: [],
  siteSettings: [],
  collections: {},
  blocks: {
    contentSection: {
      slug: 'contentSection',
      labels: { singular: 'Section', plural: 'Sections' },
      fields: [text('anchor'), { type: 'richText', name: 'content', blocks: ['faq'] }],
    },
  },
} as unknown as StudioSchema;

const DOC = {
  name: 'Seniors',
  metaTitle: '',
  heroSection: { heading: 'Car Insurance for Seniors', ctaUrl: '/quotes' },
  contentSections: [
    {
      id: 'g1',
      contentSection: [
        { id: 'b1', blockType: 'contentSection', anchor: 'costs', content: RICH },
        { id: 'b2', blockType: 'contentSection', anchor: 'more', content: richTextOf([]) },
      ],
    },
  ],
};

describe('headings in rich text', () => {
  it('offers plain headings only, and keeps their formatting when reworded', () => {
    expect(richHeadings(RICH)).toEqual([{ index: 0, text: 'Costs Compared' }]);
    const next = withHeadingText(RICH, 0, 'Costs Compared', 'Costs')!;
    const node = (next.root as { children: { children: Record<string, unknown>[] }[] })
      .children[0]!;
    expect(node.children).toEqual([{ ...bold, text: 'Costs' }]);
    // Edited since: left alone.
    expect(withHeadingText(RICH, 0, 'Something else', 'Costs')).toBeNull();
    expect(withHeadingText(RICH, 2, 'See a link', 'x')).toBeNull();
  });

  it('knows heading fields by their last word', () => {
    expect(isHeadingField('heading')).toBe(true);
    expect(isHeadingField('customHeading')).toBe(true);
    expect(isHeadingField('subheading')).toBe(false);
    expect(isHeadingField('metaTitle')).toBe(false);
  });
});

describe('texts in scope', () => {
  it('collects the whole page: fields ✨ offers and rich headings, not data fields', () => {
    const { texts, targets } = collectTexts(SCHEMA, DOC, null, 'pages');
    expect(texts.map((item) => [item.id, item.label, item.text, item.heading])).toEqual([
      ['t1', 'Name', 'Seniors', false],
      ['t2', 'Meta title', '', false],
      ['t3', 'Heading', 'Car Insurance for Seniors', true],
      ['t4', 'Heading', 'Costs Compared', true],
    ]);
    expect(texts[3]!.place).toBe('Content sections 1 › Section 1 › Content');
    expect(targets.get('t4')).toEqual({
      kind: 'heading',
      path: 'contentSections.0.contentSection.0.content',
      index: 0,
      before: 'Costs Compared',
    });
  });

  it('keeps to the selected block', () => {
    const { texts } = collectTexts(SCHEMA, DOC, 'contentSections.0.contentSection.0', 'pages');
    expect(texts.map((item) => item.text)).toEqual(['Costs Compared']);
  });
});

describe('where new sections go', () => {
  it('after the selected section, else at the end of the last group', () => {
    expect(sectionPlaceOf(DOC, 'contentSections.0.contentSection.0.content#x')).toMatchObject({
      listPath: 'contentSections.0.contentSection',
      at: 1,
    });
    expect(sectionPlaceOf(DOC, 'heroSection')).toMatchObject({ at: 2, after: null });
    expect(sectionPlaceOf({}, null)).toEqual({ kind: 'new-group', groupsPath: 'contentSections' });
  });

  it('on a page with sections, in its Article body (the old groups are hidden there)', () => {
    const withBody = {
      ...DOC,
      body: [
        { blockType: 'hero' },
        { blockType: 'articleBody', groups: [{ contentSection: [{ id: 'a' }, { id: 'b' }] }] },
      ],
    };
    expect(sectionPlaceOf(withBody, null)).toEqual({
      kind: 'list',
      listPath: 'body.1.groups.0.contentSection',
      at: 2,
      after: null,
    });
    expect(sectionPlaceOf(withBody, 'body.1.groups.0.contentSection.0.content#x')).toMatchObject({
      listPath: 'body.1.groups.0.contentSection',
      at: 1,
      after: 'the selected section',
    });
    // The old groups' paths do not count there.
    expect(sectionPlaceOf(withBody, 'contentSections.0.contentSection.0')).toMatchObject({ at: 2 });
    expect(sectionPlaceOf({ body: [{ blockType: 'articleBody', groups: [] }] }, null)).toEqual({
      kind: 'new-group',
      groupsPath: 'body.0.groups',
    });
  });

  it('on a page with sections and no Article body, in the body itself', () => {
    const body = [
      { blockType: 'hero' },
      { blockType: 'contentSection', id: 'a' },
      { blockType: 'sources', id: 's' },
      { blockType: 'articleHub' },
    ];
    // After its last content block, not after the hub.
    expect(sectionPlaceOf({ body }, null)).toEqual({
      kind: 'list',
      listPath: 'body',
      at: 3,
      after: 'the last content section',
    });
    // Its page type does not allow them there: nowhere.
    expect(sectionPlaceOf({ body }, null, false)).toEqual({ kind: 'none' });
    expect(sectionPlaceOf({ body }, 'body.1.content#x')).toEqual({
      kind: 'list',
      listPath: 'body',
      at: 2,
      after: 'the selected section',
    });
    // The hero is not a section: the end of the content blocks still.
    expect(sectionPlaceOf({ body }, 'body.0')).toMatchObject({
      at: 3,
      after: 'the last content section',
    });
    // No content block yet: at the end.
    expect(sectionPlaceOf({ body: [{ blockType: 'hero' }] }, null)).toEqual({
      kind: 'list',
      listPath: 'body',
      at: 1,
      after: null,
    });
  });

  it('with an Article body too: after a selected body section, else in the groups', () => {
    const body = [
      { blockType: 'contentSection', id: 'a' },
      { blockType: 'articleBody', groups: [{ contentSection: [{ id: 'b' }] }] },
    ];
    expect(sectionPlaceOf({ body }, 'body.0')).toMatchObject({ listPath: 'body', at: 1 });
    expect(sectionPlaceOf({ body }, null)).toMatchObject({
      listPath: 'body.1.groups.0.contentSection',
      at: 1,
    });
    expect(sectionPlaceOf({ body }, 'body.1.groups.0.contentSection.0')).toMatchObject({
      listPath: 'body.1.groups.0.contentSection',
      after: 'the selected section',
    });
  });
});

const REQUEST: AiPageEditRequest = {
  instruction: 'Shorten all headings',
  scope: 'Whole page',
  page: { name: 'Seniors', type: 'Insurance guide', heading: '', description: '' },
  texts: collectTexts(SCHEMA, DOC, null, 'pages').texts,
  canAddSections: true,
};

describe('the server’s checks', () => {
  it('accepts a request and refuses a broken one', () => {
    expect(checkEdit(REQUEST)).toMatchObject({ ok: true, value: { texts: REQUEST.texts } });
    expect(checkEdit({ ...REQUEST, instruction: ' ' }).ok).toBe(false);
    expect(checkEdit({ ...REQUEST, texts: [{ ...REQUEST.texts[0], id: '../x' }] }).ok).toBe(false);
    const twice = [REQUEST.texts[0], REQUEST.texts[0]];
    expect(checkEdit({ ...REQUEST, texts: twice }).ok).toBe(false);
  });

  it('keeps only changes to texts that were sent, new, once', () => {
    const tidy = tidyEdit(
      {
        changes: [
          { kind: 'text', id: 't3', text: 'Senior Car Insurance' },
          { kind: 'text', id: 't3', text: 'Again' },
          { kind: 'text', id: 't99', text: 'Unknown' },
          { kind: 'text', id: 't1', text: 'Seniors' },
          { kind: 'section', section: { kind: 'faq', heading: 'FAQ' }, content: {} },
          {
            kind: 'section',
            section: { kind: 'video', heading: 'Tips' },
            content: { paragraphs: ['Compare.'] },
          },
        ],
        note: 'Done.',
      },
      REQUEST,
    );
    expect(tidy.changes).toEqual([
      { kind: 'text', id: 't3', text: 'Senior Car Insurance' },
      {
        kind: 'section',
        section: { kind: 'text', heading: 'Tips' },
        content: { paragraphs: ['Compare.'] },
      },
    ]);
    expect(tidy.dropped).toBe(4);
    expect(tidy.note).toBe('Done.');
    const many = Array.from({ length: MAX_CHANGES + 5 }, () => ({
      kind: 'section',
      section: { kind: 'text', heading: 'H' },
      content: { paragraphs: ['P'] },
    }));
    expect(tidyEdit({ changes: many }, REQUEST).changes).toHaveLength(MAX_CHANGES);
    expect(tidyEdit({ changes: many }, { ...REQUEST, canAddSections: false }).changes).toEqual([]);
  });
});

describe('cards, accordions and bar charts', () => {
  it("keeps their parts, without the file's format marker in the heading", () => {
    const { changes } = tidyEdit(
      {
        changes: [
          {
            kind: 'section',
            section: { kind: 'cards', heading: 'Key facts [CARDS]' },
            content: {
              paragraphs: ['Here are the basics.'],
              cards: [
                { title: 'Usually one accident', text: 'First accident only.', icon: 'Number one' },
                { title: '', text: '', icon: 'Empty' },
              ],
            },
          },
          {
            kind: 'section',
            section: { kind: 'accordion', heading: 'Frequently asked questions [ACCORDION]' },
            content: {
              paragraphs: [],
              accordion: [{ title: 'Does it transfer?', text: 'No.' }, { title: 'No text' }],
            },
          },
          {
            kind: 'section',
            section: { kind: 'barChart', heading: 'Example [graph]' },
            content: {
              paragraphs: [],
              barChart: {
                title: 'Example yearly premium',
                bars: [
                  { label: 'Before the accident', value: '$2,000' },
                  { label: 'No number', value: 'n/a' },
                ],
                footnote: 'Not a quote.',
              },
            },
          },
        ],
      },
      REQUEST,
    );
    expect(changes.map((change) => change.kind === 'section' && change.section)).toEqual([
      { kind: 'cards', heading: 'Key facts' },
      { kind: 'accordion', heading: 'Frequently asked questions' },
      { kind: 'barChart', heading: 'Example' },
    ]);
    expect(changes.map((change) => change.kind === 'section' && change.content)).toEqual([
      {
        paragraphs: ['Here are the basics.'],
        cards: [
          { title: 'Usually one accident', text: 'First accident only.', icon: 'Number one' },
        ],
      },
      { paragraphs: [], accordion: [{ title: 'Does it transfer?', text: 'No.' }] },
      {
        paragraphs: [],
        barChart: {
          title: 'Example yearly premium',
          bars: [{ label: 'Before the accident', value: '$2,000' }],
          footnote: 'Not a quote.',
        },
      },
    ]);
  });

  it("draws a bar at the value's number", () => {
    expect(barNumber('$2,400')).toBe(2400);
    expect(barNumber('40%')).toBe(40);
    expect(barNumber('1.5 years')).toBe(1.5);
    expect(barNumber('n/a')).toBeNull();
  });
});

describe('applying', () => {
  it('applies chosen changes, leaves texts edited since alone, places sections', () => {
    const { targets } = collectTexts(SCHEMA, DOC, null, 'pages');
    const edited = { ...DOC, heroSection: { ...DOC.heroSection, heading: 'Typed meanwhile' } };
    const plan = planApply(
      SCHEMA,
      edited,
      [
        { kind: 'text', id: 't2', text: 'Seniors: Guide' },
        { kind: 'text', id: 't3', text: 'Senior Car Insurance' },
        { kind: 'text', id: 't4', text: 'Costs' },
        {
          kind: 'section',
          section: { kind: 'text', heading: 'Discounts' },
          content: { paragraphs: ['Ask.'] },
        },
      ],
      targets,
      sectionPlaceOf(edited, 'contentSections.0.contentSection.0'),
    );
    expect(plan.applied).toBe(3);
    expect(plan.stale).toBe(1);
    expect(plan.firstSection).toBe('contentSections.0.contentSection.1');
    expect(plan.topKeys.sort()).toEqual(['contentSections', 'metaTitle']);
    const list = plan.steps.find((step) => step.kind === 'list');
    expect(list?.kind === 'list' && list.list.map((row) => (row as { id?: string }).id)).toEqual([
      'b1',
      expect.any(String),
      'b2',
    ]);
    expect(list?.kind === 'list' && list.map(1)).toBe(2);
  });
});

describe('the sample AI tab', () => {
  it('adds sections and shortens headings, and says what it understands', () => {
    const answer = mockEdit({ ...REQUEST, instruction: 'Add an FAQ section, shorten headings' });
    expect(answer.changes).toEqual([
      expect.objectContaining({
        kind: 'section',
        section: { kind: 'faq', heading: expect.any(String) },
      }),
      { kind: 'text', id: 't3', text: 'Car Insurance' },
    ]);
    expect(mockEdit({ ...REQUEST, instruction: 'Make it sing' }).note).toMatch(/understands/);
    expect(mockEdit({ ...REQUEST, instruction: 'Add an FAQ', canAddSections: false }).note).toMatch(
      /cannot be added/,
    );
  });
});

describe('questions (step 2)', () => {
  const asked = { from: 'ai' as const, text: 'Which section?' };
  const answered = { from: 'editor' as const, text: 'The FAQ.' };

  it('checks the conversation sent', () => {
    const base = { ...REQUEST, texts: [] };
    expect(checkEdit({ ...base, conversation: [asked, answered] })).toMatchObject({
      ok: true,
      value: { conversation: [asked, answered] },
    });
    expect(checkEdit(base)).toMatchObject({ ok: true });
    expect((checkEdit(base) as { value: object }).value).not.toHaveProperty('conversation');
    expect(checkEdit({ ...base, conversation: [{ from: 'system', text: 'x' }] }).ok).toBe(false);
    expect(checkEdit({ ...base, conversation: [{ from: 'ai', text: '' }] }).ok).toBe(false);
    expect(checkEdit({ ...base, conversation: Array(5).fill(asked) }).ok).toBe(false);
  });

  it('takes questions instead of changes, at most 3, while rounds are left', () => {
    const answer = {
      questions: ['Which section?', 'Which section?', 'Who for?', 'Why?', 'When?'],
      changes: [{ kind: 'text', id: REQUEST.texts[0]!.id, text: 'New' }],
    };
    expect(tidyEdit(answer, REQUEST)).toEqual({
      changes: [],
      dropped: 0,
      questions: ['Which section?', 'Who for?', 'Why?'],
    });
    const after = { ...REQUEST, conversation: [asked, answered, asked, answered] };
    const tidy = tidyEdit(answer, after);
    expect(tidy.questions).toBeUndefined();
    expect(tidy.changes).toHaveLength(1);
    expect(tidyEdit({ ...answer, questions: ['', '  '] }, REQUEST).changes).toHaveLength(1);
  });

  it('the sample AI asks about a vague instruction, then goes by the answer', () => {
    const vague = { ...REQUEST, instruction: 'Improve this page' };
    expect(mockEdit(vague).questions?.length).toBeGreaterThan(0);
    const next = mockEdit({
      ...vague,
      conversation: [asked, { from: 'editor', text: 'Add an FAQ section' }],
    });
    expect(next.questions).toBeUndefined();
    expect(next.changes.some((change) => change.kind === 'section')).toBe(true);
  });
});

describe('table cells', () => {
  const TABLE_SCHEMA = {
    ...SCHEMA,
    pages: [{ type: 'blocks', name: 'body', blocks: ['simpleTable'] } as unknown as StudioField],
    blocks: {
      simpleTable: {
        slug: 'simpleTable',
        labels: { singular: 'Table', plural: 'Tables' },
        fields: [{ type: 'richText', name: 'table', label: 'Table', blocks: [], tableOnly: true }],
      },
    },
  } as unknown as StudioSchema;
  const doc = () => ({
    body: [
      {
        id: 'tb',
        blockType: 'simpleTable',
        table: tableDataRichText({
          thead: [{ value: 'Coverage' }, { value: 'Minimum' }],
          tbody: [
            { body: [{ value: 'Liability' }, { value: '' }] },
            { body: [{ value: 'See [rules](/texas)' }, { value: 'a\nb' }] },
          ],
        }),
      },
    ],
  });

  it('offers plain and empty cells, not cells with links or line breaks', () => {
    const { texts } = collectTexts(TABLE_SCHEMA, doc(), 'body.0', 'pages');
    expect(texts.map((t) => [t.label, t.place, t.text])).toEqual([
      ['Table header cell', 'Table 1 › Table › Row 1, column 1', 'Coverage'],
      ['Table header cell', 'Table 1 › Table › Row 1, column 2', 'Minimum'],
      ['Table cell', 'Table 1 › Table › Row 2, column 1', 'Liability'],
      ['Table cell', 'Table 1 › Table › Row 2, column 2', ''],
    ]);
  });

  it('rewrites a cell, keeps its formatting, and leaves a cell edited since alone', () => {
    const start = doc();
    const { targets } = collectTexts(TABLE_SCHEMA, start, null, 'pages');
    // Someone typed in "Minimum" meanwhile.
    const edited = structuredClone(start);
    type Node = { text?: string; children: Node[] };
    const root = (edited.body[0]!.table as unknown as { root: Node }).root;
    root.children[0]!.children[0]!.children[1]!.children[0]!.children[0]!.text = 'Least';
    const plan = planApply(
      TABLE_SCHEMA,
      edited,
      [
        { kind: 'text', id: 't1', text: 'Cover' },
        { kind: 'text', id: 't2', text: 'Lowest' },
        { kind: 'text', id: 't4', text: '$30,000' },
      ],
      targets,
      { kind: 'none' },
    );
    expect(plan.applied).toBe(2);
    expect(plan.stale).toBe(1);
    const step = plan.steps.filter((s) => s.kind === 'set').at(-1);
    expect(step?.kind === 'set' && richTextTableData(step.value)).toEqual({
      thead: [{ value: 'Cover' }, { value: 'Least' }],
      tbody: [
        { body: [{ value: 'Liability' }, { value: '$30,000' }] },
        { body: [{ value: 'See [rules](/texas)' }, { value: 'a\nb' }] },
      ],
    });
  });
});

describe('headings AI may reword', () => {
  const heading = (...children: Record<string, unknown>[]) => ({
    root: { children: [{ type: 'heading', tag: 'h2', children }] },
  });
  it('are only those formatted alike throughout', () => {
    const t = (text: string, format = 0) => ({ type: 'text', text, format });
    expect(richHeadings(heading(t('Best '), t('plans')))).toEqual([
      { index: 0, text: 'Best plans' },
    ]);
    expect(richHeadings(heading(t('Best '), t('2025', 1), t(' plans')))).toEqual([]);
  });
});
