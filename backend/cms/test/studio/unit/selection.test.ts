import { describe, expect, it } from 'vitest';

import { findField, humanize, resolveSelection } from '@/studio/lib/selection';

import { homeDoc, schema } from '../fixtures/schema';

const crumbs = (path: string | null) =>
  resolveSelection(schema, homeDoc(), path)?.crumbs.map((crumb) => [crumb.kind, crumb.label]);

describe('resolveSelection', () => {
  it('shows the page when nothing is selected', () => {
    const selection = resolveSelection(schema, homeDoc(), null)!;
    expect(selection.target.kind).toBe('page');
    expect(crumbs(null)).toEqual([['page', 'Home']]);
  });

  it('finds a top-level block inside a tab', () => {
    const selection = resolveSelection(schema, homeDoc(), 'sections.0')!;
    expect(selection.target).toMatchObject({ kind: 'block', path: 'sections.0' });
    expect(selection.target.data).toMatchObject({ heading: 'Compare insurance' });
    expect(crumbs('sections.0')).toEqual([
      ['page', 'Home'],
      ['block', 'Home hero'],
    ]);
  });

  it('walks nested blocks, with every block on the way in the breadcrumb', () => {
    expect(crumbs('sections.1.innerSection.1')).toEqual([
      ['page', 'Home'],
      ['block', 'Page section'],
      ['block', 'Tabs'],
    ]);
  });

  it('finds a block embedded in rich text, through an array row', () => {
    const selection = resolveSelection(
      schema,
      homeDoc(),
      'sections.1.innerSection.1.items.0.content#emb',
    )!;
    expect(selection.target).toMatchObject({ kind: 'block', block: { slug: 'logoCarousel' } });
    expect(crumbs('sections.1.innerSection.1.items.0.content#emb')).toEqual([
      ['page', 'Home'],
      ['block', 'Page section'],
      ['block', 'Tabs'],
      ['block', 'Logo carousel'],
    ]);
  });

  it('selects field areas: a group, an array row, a named tab, a whole list', () => {
    const doc = { ...homeDoc(), template: 'insurance', heroSection: { heading: 'Hi' } };
    expect(resolveSelection(schema, doc, 'heroSection')!.crumbs.at(-1)).toEqual({
      path: 'heroSection',
      label: 'Hero',
      kind: 'field',
    });
    expect(crumbs('contentSections.0')?.at(-1)).toEqual(['field', 'Section group 1']);
    expect(resolveSelection(schema, homeDoc(), 'seo')!.target.data).toEqual({
      metaTitle: 'Compare',
    });
    expect(resolveSelection(schema, homeDoc(), 'sections')!.target).toMatchObject({
      kind: 'field',
      fields: [{ name: 'sections' }],
    });
  });

  it('returns null for paths that lead nowhere', () => {
    for (const path of [
      '',
      'nope',
      'sections.9',
      'sections.x',
      'sections.-1',
      'sections.01',
      'name',
      'sections.0.heading',
      'sections.1.innerSection.1.items.0.content#missing',
      'sections#s0',
      'sections.1.innerSection.1.items.0.label#emb',
    ]) {
      expect(resolveSelection(schema, homeDoc(), path), path).toBeNull();
    }
  });

  it('does not accept a block type the field does not allow', () => {
    const doc = homeDoc();
    (doc.sections[0] as { blockType: string }).blockType = 'tabs';
    expect(resolveSelection(schema, doc, 'sections.0')).toBeNull();
  });
});

describe('findField', () => {
  it('looks through rows, collapsibles and unnamed tabs, and treats named tabs as groups', () => {
    expect(findField(schema.pages, 'sections')?.type).toBe('blocks');
    expect(findField(schema.blocks.pageSection!.fields, 'title')?.type).toBe('text');
    expect(findField(schema.pages, 'seo')).toMatchObject({ type: 'group', label: 'SEO' });
    expect(findField(schema.pages, 'metaTitle')).toBeNull();
  });
});

describe('humanize', () => {
  it('turns names into labels', () => {
    expect(humanize('detailedCarrierCardItem')).toBe('Detailed carrier card item');
    expect(humanize('faq_block')).toBe('Faq block');
  });
});
