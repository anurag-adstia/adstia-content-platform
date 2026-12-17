import type { StudioField, StudioSchema } from '@adstia/sdk';

import { copyPageFields, newBlock, newRow } from '@/studio/lib/lists';
import { findField } from '@/studio/lib/selection';

import { articleSectionsOf, buildSection } from './build';
import type { AiPageContent, AiPagePlan } from './types';

/**
 * New page with AI builds real page sections (studio-ai.md §10): the reviewed plan's sections
 * go into the page type's starter page (or a template picked in New page), in place of its
 * sample Content Sections; with no starter, into a default layout (Hero, then an Article body
 * for article types, as the old article fields rendered). Pure: the server action reads the
 * starter and creates the page.
 */

type Data = Record<string, unknown>;

export interface PageLayout {
  /** The starter page's sections; null: no starter, the default layout. */
  body: Data[] | null;
  /** An article type: the default layout holds the sections in an Article body. */
  article: boolean;
  /** Section blocks the page type allows; empty: every one. */
  allowedBlocks: string[];
}

export interface BuiltAiPage {
  /** Fields to create the page with: `body` and the SEO fields. */
  fields: Data;
  /** What could not be placed, to tell the editor. */
  skipped: string[];
  /** Paths the plan wrote (its sections, the Hero's texts, SEO): not rewritten again. */
  written: string[];
}

const HEROES = new Set(['hero', 'homeHeroSection']);

const rows = (value: unknown): Data[] => (Array.isArray(value) ? (value as Data[]) : []);
const has = (fields: StudioField[] | undefined, name: string) =>
  findField(fields ?? [], name) !== null;

/**
 * `list` with its Content Sections replaced by `sections`, put where the first one was (at the
 * end when it has none). Other blocks keep their places.
 */
function replaceSections(list: Data[], sections: Data[]): { list: Data[]; at: number } {
  const first = list.findIndex((row) => row.blockType === 'contentSection');
  const kept = list.filter((row) => row.blockType !== 'contentSection');
  // Rows before the first Content Section stay before the new ones.
  const at = first === -1 ? kept.length : first;
  return { list: [...kept.slice(0, at), ...sections, ...kept.slice(at)], at };
}

/**
 * Where the sections go in a body, and the body with them there: the first Article body's group
 * that has Content Sections (else its first group); else the body's own Content Sections; else
 * right after the Hero. Null when the body has no place for them.
 */
export function placeSections(
  schema: StudioSchema,
  body: Data[],
  sections: Data[],
  allowed: (slug: string) => boolean,
): { body: Data[]; paths: string[] } | null {
  const takes = (field: { blocks?: string[] } | undefined) =>
    Boolean(field?.blocks?.includes('contentSection'));
  const paths = (listPath: string, at: number) =>
    sections.map((_, index) => `${listPath}.${at + index}`);

  const article = body.findIndex(
    (row) => row.blockType === 'articleBody' && rows(row.groups).length > 0,
  );
  const groupsField = findField(schema.blocks.articleBody?.fields ?? [], 'groups');
  const groupBlocks =
    groupsField?.type === 'array' ? findField(groupsField.fields ?? [], 'contentSection') : null;
  if (article !== -1 && takes(groupBlocks ?? undefined)) {
    const groups = rows(body[article]!.groups);
    const withSections = groups.findIndex((group) =>
      rows(group.contentSection).some((row) => row.blockType === 'contentSection'),
    );
    const g = Math.max(0, withSections);
    const placed = replaceSections(rows(groups[g]!.contentSection), sections);
    const next = [...body];
    next[article] = {
      ...body[article],
      groups: groups.map((group, index) =>
        index === g ? { ...group, contentSection: placed.list } : group,
      ),
    };
    return { body: next, paths: paths(`body.${article}.groups.${g}.contentSection`, placed.at) };
  }

  if (!takes(findField(schema.pages, 'body') ?? undefined) || !allowed('contentSection')) {
    return null;
  }
  if (body.some((row) => row.blockType === 'contentSection')) {
    const placed = replaceSections(body, sections);
    return { body: placed.list, paths: paths('body', placed.at) };
  }
  const at = body.findIndex((row) => HEROES.has(String(row.blockType))) + 1;
  return {
    body: [...body.slice(0, at), ...sections, ...body.slice(at)],
    paths: paths('body', at),
  };
}

/** The default layout: a Hero, then an Article body with one group for article types. */
function defaultBody(schema: StudioSchema, layout: PageLayout): Data[] {
  const allowed = (slug: string) =>
    Boolean(schema.blocks[slug]) &&
    (!layout.allowedBlocks.length || layout.allowedBlocks.includes(slug));
  const body: Data[] = [];
  const hero = allowed('hero') ? newBlock(schema, 'hero') : undefined;
  if (hero) body.push(hero);
  const groups = findField(schema.blocks.articleBody?.fields ?? [], 'groups');
  if (layout.article && allowed('articleBody') && groups?.type === 'array') {
    const article = newBlock(schema, 'articleBody')!;
    article.groups = [{ ...newRow(schema, groups), contentSection: [] }];
    body.push(article);
  }
  return body;
}

/** The page for a reviewed plan and its text, in the starter's layout or the default one. */
export function buildAiPage(
  schema: StudioSchema,
  plan: AiPagePlan,
  content: AiPageContent,
  layout: PageLayout,
): BuiltAiPage {
  const fields: Data = {};
  const skipped: string[] = [];
  const written: string[] = ['name'];

  for (const name of ['metaTitle', 'metaDescription'] as const) {
    if (has(schema.pages, name) && plan[name].trim()) {
      fields[name] = plan[name].trim();
      written.push(name);
    }
  }

  // The starter's rows get fresh ids: the new page's rows must not reuse its.
  let body = layout.body
    ? rows(copyPageFields(schema, { body: layout.body }).body)
    : defaultBody(schema, layout);

  const hero = body.findIndex((row) => HEROES.has(String(row.blockType)));
  if (hero === -1) {
    if (plan.heroHeading.trim()) skipped.push('the hero heading (the layout has no Hero)');
  } else {
    const heroFields = schema.blocks[String(body[hero]!.blockType)]?.fields;
    const texts: Data = {};
    for (const [name, value] of [
      ['heading', plan.heroHeading],
      ['subheading', plan.heroSubheading],
    ] as const) {
      if (has(heroFields, name) && value.trim()) texts[name] = value.trim();
    }
    body = body.map((row, index) => (index === hero ? { ...row, ...texts } : row));
  }

  // The Hero's texts, wherever the Hero ends up once the sections are placed.
  const heroId = hero === -1 ? undefined : body[hero]!.id;
  const heroPaths = (final: Data[]) => {
    const at = heroId === undefined ? -1 : final.findIndex((row) => row.id === heroId);
    return at === -1 ? [] : [`body.${at}.heading`, `body.${at}.subheading`];
  };

  const sections = articleSectionsOf(schema);
  if (!sections.ok) {
    skipped.push(`the page sections (${sections.reason})`);
    fields.body = body;
    return { fields, skipped, written: [...written, ...heroPaths(body)] };
  }
  const textById = new Map(content.sections.map((section) => [section.id, section]));
  const blocks = plan.sections.map((planned) => {
    const built = buildSection(
      schema,
      sections.value,
      planned,
      textById.get(planned.id) ?? { id: planned.id, paragraphs: [] },
    );
    skipped.push(...built.skipped);
    return built.block;
  });

  const allowed = (slug: string) =>
    !layout.allowedBlocks.length || layout.allowedBlocks.includes(slug);
  const placed = placeSections(schema, body, blocks, allowed);
  if (!placed) {
    skipped.push('the page sections (this layout has no place for Content Sections)');
    fields.body = body;
    return { fields, skipped, written: [...written, ...heroPaths(body)] };
  }
  fields.body = placed.body;
  written.push(...placed.paths);
  return { fields, skipped, written: [...written, ...heroPaths(placed.body)] };
}

/** Whether `path` is one the plan wrote, or inside one. */
export const isWritten = (path: string, written: readonly string[]) =>
  written.some((done) => path === done || path.startsWith(`${done}.`));
