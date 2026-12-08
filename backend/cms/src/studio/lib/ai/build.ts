import type { StudioField, StudioSchema } from '@adstia/sdk';

import { newBlock, newId, newRow } from '@/studio/lib/lists';
import { findField } from '@/studio/lib/selection';

import type { AiPageContent, AiPagePlan, AiSectionContent, AiSectionKind } from './types';

/**
 * Content → page fields (studio-ai.md §3, §4). Rich text is built in the exact shape Payload's
 * Lexical editor stores (taken from migrated pages, checked by the round-trip test); blocks start
 * from their own defaults (newBlock / newRow), and only where the live schema allows them. A
 * backend therefore only writes text, and a draft is always valid page data.
 */

type Data = Record<string, unknown>;

// ── Lexical nodes, as Payload stores them ────────────────────────────────────────────────────

export const textNode = (text: string): Data => ({
  mode: 'normal',
  text,
  type: 'text',
  style: '',
  detail: 0,
  format: 0,
  version: 1,
});

const paragraph = (text: string): Data => ({
  type: 'paragraph',
  format: '',
  indent: 0,
  version: 1,
  children: text ? [textNode(text)] : [],
  direction: 'ltr',
  textStyle: '',
  textFormat: 0,
});

const heading = (text: string, tag: 'h2' | 'h3' = 'h2'): Data => ({
  tag,
  type: 'heading',
  format: '',
  indent: 0,
  version: 1,
  children: [textNode(text)],
  direction: 'ltr',
});

const bulletList = (items: string[]): Data => ({
  tag: 'ul',
  type: 'list',
  start: 1,
  format: '',
  indent: 0,
  version: 1,
  children: items.map((item, index) => ({
    type: 'listitem',
    value: index + 1,
    format: '',
    indent: 0,
    version: 1,
    children: [textNode(item)],
    direction: 'ltr',
  })),
  listType: 'bullet',
  direction: 'ltr',
});

const blockNode = (fields: Data): Data => ({ type: 'block', fields, format: '', version: 2 });

/** A rich-text value: Payload's `{ root }` document. */
export const richTextOf = (children: Data[]): Data => ({
  root: { type: 'root', format: '', indent: 0, version: 1, children, direction: 'ltr' },
});

const paragraphsOf = (texts: string[]) =>
  richTextOf(texts.filter((text) => text.trim()).map((text) => paragraph(text.trim())));

// ── Helpers ──────────────────────────────────────────────────────────────────────────────────

/** An anchor id for the table of contents: "How to Save" → "how-to-save". */
export const anchorOf = (text: string) =>
  text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/[\s_]+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 60);

const has = (fields: StudioField[] | undefined, name: string) =>
  Boolean(fields && findField(fields, name));

/** The block embedded for each section kind (text has none). */
const KIND_BLOCK: Record<Exclude<AiSectionKind, 'text'>, string> = {
  faq: 'faq',
  table: 'simpleTable',
  quickFacts: 'quickFacts',
  cta: 'ctaBox',
};

/** The kind's block, filled from its content; undefined when the schema has no such block. */
function kindBlock(schema: StudioSchema, section: AiSectionContent, kind: AiSectionKind) {
  if (kind === 'text') return undefined;
  const block = newBlock(schema, KIND_BLOCK[kind]);
  if (!block) return undefined;
  if (kind === 'faq' && section.faq) {
    block.faqItem = section.faq.map((item) => ({
      id: newId(),
      question: item.question,
      answer: paragraphsOf([item.answer]),
    }));
  }
  if (kind === 'table' && section.table) {
    block.title = section.table.title;
    block.table_data = {
      ...(block.table_data as Data | undefined),
      thead: section.table.header.map((value) => ({ id: newId(), value })),
      tbody: section.table.rows.map((row) => ({
        id: newId(),
        body: row.map((value) => ({ id: newId(), value })),
      })),
    };
  }
  if (kind === 'quickFacts' && section.quickFacts) {
    block.title = section.quickFacts.title;
    block.items = richTextOf([bulletList(section.quickFacts.items)]);
  }
  if (kind === 'cta' && section.cta) {
    block.customHeading = section.cta.heading;
    block.customSubheading = section.cta.subheading;
  }
  return block;
}

// ── Sections ─────────────────────────────────────────────────────────────────────────────────

/** Where article sections live: the `contentSections` groups and their `contentSection` blocks. */
export interface ArticleSections {
  /** The array of section groups (`contentSections`). */
  groups: StudioField;
  /** The blocks field inside a group (`contentSection`). */
  blocks: StudioField;
}

/** The page's article sections, or why it has none. */
export function articleSectionsOf(
  schema: StudioSchema,
): { ok: true; value: ArticleSections } | { ok: false; reason: string } {
  const groups = findField(schema.pages, 'contentSections');
  const blocks = groups?.type === 'array' ? findField(groups.fields ?? [], 'contentSection') : null;
  if (!groups || !blocks || blocks.type !== 'blocks') {
    return { ok: false, reason: 'this content type has no content sections' };
  }
  if (!schema.blocks.contentSection || !blocks.blocks?.includes('contentSection')) {
    return { ok: false, reason: 'content sections are not allowed here' };
  }
  return { ok: true, value: { groups, blocks } };
}

/**
 * One `contentSection` block: the heading as H2, the paragraphs, then the kind's block when the
 * section's rich text allows it (else it is named in `skipped`).
 */
export function buildSection(
  schema: StudioSchema,
  sections: ArticleSections,
  planned: { kind: AiSectionKind; heading: string },
  written: AiSectionContent,
): { block: Data; skipped: string[] } {
  const sectionBlock = schema.blocks.contentSection!;
  const richField = findField(sectionBlock.fields, 'content');
  const embeddable = new Set(richField?.blocks ?? []);
  const skipped: string[] = [];

  const children: Data[] = [heading(planned.heading.trim())];
  for (const text of written.paragraphs) if (text.trim()) children.push(paragraph(text.trim()));

  const extra = kindBlock(schema, written, planned.kind);
  if (extra) {
    if (embeddable.has(String(extra.blockType))) children.push(blockNode(extra));
    else skipped.push(`the ${String(extra.blockType)} block in "${planned.heading}"`);
  }

  const block = newRow(schema, sections.blocks, 'contentSection');
  if (has(sectionBlock.fields, 'anchor')) block.anchor = anchorOf(planned.heading);
  if (has(sectionBlock.fields, 'includeTableContent')) block.includeTableContent = true;
  block.content = richTextOf(children);
  return { block, skipped };
}

// ── The page ─────────────────────────────────────────────────────────────────────────────────

export interface BuiltPage {
  /** Top-level page fields to create the draft with. */
  fields: Data;
  /** What could not be placed (a block the schema does not allow there), to tell the editor. */
  skipped: string[];
}

/** The article-layout page (Insurance guide, Carrier review) for a reviewed plan and its text. */
export function buildArticlePage(
  schema: StudioSchema,
  plan: AiPagePlan,
  content: AiPageContent,
): BuiltPage {
  const fields: Data = {};
  const skipped: string[] = [];
  const pages = schema.pages;

  if (has(pages, 'metaTitle') && plan.metaTitle.trim()) fields.metaTitle = plan.metaTitle.trim();
  if (has(pages, 'metaDescription') && plan.metaDescription.trim()) {
    fields.metaDescription = plan.metaDescription.trim();
  }

  const hero = findField(pages, 'heroSection');
  if (hero?.type === 'group') {
    const heroFields: Data = {};
    if (has(hero.fields, 'heading') && plan.heroHeading.trim()) {
      heroFields.heading = plan.heroHeading.trim();
    }
    if (has(hero.fields, 'subheading') && plan.heroSubheading.trim()) {
      heroFields.subheading = plan.heroSubheading.trim();
    }
    if (Object.keys(heroFields).length) fields.heroSection = heroFields;
  }

  const sections = articleSectionsOf(schema);
  if (!sections.ok) {
    skipped.push(`the page sections (${sections.reason})`);
    return { fields, skipped };
  }

  const textById = new Map(content.sections.map((section) => [section.id, section]));
  const blocks = plan.sections.map((planned) => {
    const written = textById.get(planned.id) ?? { id: planned.id, paragraphs: [] };
    const built = buildSection(schema, sections.value, planned, written);
    skipped.push(...built.skipped);
    return built.block;
  });

  // One group holding every section, as the migrated articles are built.
  fields.contentSections = [{ ...newRow(schema, sections.value.groups), contentSection: blocks }];
  return { fields, skipped };
}
