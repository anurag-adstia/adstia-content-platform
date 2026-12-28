/* eslint-disable @typescript-eslint/no-explicit-any -- walks Payload's sanitized field union */
/**
 * The schema the studio builds its forms from (studio.md §3.2): the page fields and every block,
 * as JSON. Functions cannot travel, so:
 * - show/hide conditions must be declarative (`showWhen`), and are sent as their rule;
 * - validation stays on the server (Payload validates every save; the studio maps the errors);
 * - relationship filters must be plain queries.
 * Anything the studio could not show faithfully throws `StudioSchemaError` with the field's
 * path, and the contract test runs this over the real config, so a field never goes missing.
 */
import { createHash } from 'node:crypto';

import type {
  StudioBlock,
  StudioCollection,
  StudioField,
  StudioOption,
  StudioSchema,
  StudioTab,
} from '@adstia/sdk';
import type { Block, Field, SanitizedConfig } from 'payload';

import { showRuleOf } from './showWhen';

/**
 * Top-level page fields the studio never edits, with the reason it shows instead. Only these
 * skip the checks below (the multi-tenant plugin's site field has a function filter).
 */
const SYSTEM_FIELDS: Record<string, string> = {
  site: 'Set from the site being edited; moving a page to another site is done in the admin.',
  _status: 'Draft or published: changed by Save and Publish, not edited as a field.',
  contentSize: 'Calculated on every save from the page content.',
};

export class StudioSchemaError extends Error {
  constructor(path: string, problem: string) {
    super(`${path}: ${problem}`);
    this.name = 'StudioSchemaError';
  }
}

/** A label or description as text: strings as they are, translations in English. */
const text = (value: unknown, path: string, what: string): string | undefined => {
  if (value === undefined || value === null || value === '') return undefined;
  if (typeof value === 'string') return value;
  if (typeof value === 'object') {
    const record = value as Record<string, unknown>;
    const english = record.en ?? Object.values(record)[0];
    if (typeof english === 'string') return english;
  }
  // Payload's own default labels are functions of the translation helper; they carry no text
  // of ours, so the studio derives a label from the field name instead.
  if (typeof value === 'function' && (what === 'label' || what === 'option label'))
    return undefined;
  throw new StudioSchemaError(path, `${what} cannot be sent to the studio (${typeof value})`);
};

const isPlainJson = (value: unknown): boolean => {
  if (value === null || ['string', 'number', 'boolean'].includes(typeof value)) return true;
  if (Array.isArray(value)) return value.every(isPlainJson);
  if (typeof value === 'object') return Object.values(value as object).every(isPlainJson);
  return false;
};

const options = (raw: unknown[], path: string): StudioOption[] =>
  raw.map((option) =>
    typeof option === 'string'
      ? { label: option, value: option }
      : {
          label: text((option as any).label, path, 'option label') ?? String((option as any).value),
          value: String((option as any).value),
        },
  );

/** Every slug a blocks field accepts, and the inline block configs it brings with it. */
const blocksOf = (field: any): { slugs: string[]; inline: Block[] } => {
  const inline = (field.blocks ?? []) as Block[];
  const references = (field.blockReferences ?? []).map((ref: string | Block) =>
    typeof ref === 'string' ? ref : ref.slug,
  );
  return { slugs: [...new Set([...references, ...inline.map((b) => b.slug)])], inline };
};

type Collect = (block: Block) => void;

export function serializeFields(
  fields: Field[],
  path: string,
  collectBlock: Collect,
  siteScoped: ReadonlySet<string> = new Set(),
): StudioField[] {
  return fields.map((field) => serializeField(field, path, collectBlock, siteScoped));
}

function serializeField(
  field: Field,
  parent: string,
  collectBlock: Collect,
  siteScoped: ReadonlySet<string>,
) {
  const f = field as any;
  const path = f.name ? (parent ? `${parent}.${f.name}` : f.name) : `${parent}[${f.type}]`;
  if (!parent && SYSTEM_FIELDS[f.name]) {
    return {
      type: f.type,
      name: f.name,
      hidden: true,
      system: SYSTEM_FIELDS[f.name],
    } as StudioField;
  }
  const admin = f.admin ?? {};

  const out: StudioField = { type: f.type };
  if (f.name) out.name = f.name;
  if (f.label === false) out.label = false;
  else {
    const label = text(f.label, path, 'label');
    if (label) out.label = label;
  }
  const description = text(admin.description, path, 'description');
  if (description) out.description = description;
  if (f.required) out.required = true;
  if (admin.readOnly) out.readOnly = true;
  if (f.custom?.studio?.adminOnly === true) out.adminOnly = true;
  if (admin.hidden || f.hidden) out.hidden = true;
  if (admin.position === 'sidebar') out.position = 'sidebar';
  if (admin.width) out.width = String(admin.width);
  if (admin.condition) {
    const rule = showRuleOf(admin.condition);
    if (!rule) {
      throw new StudioSchemaError(path, 'condition is a function; build it with showWhen()');
    }
    out.showWhen = rule;
  }
  if (f.defaultValue !== undefined && typeof f.defaultValue !== 'function') {
    if (!isPlainJson(f.defaultValue)) throw new StudioSchemaError(path, 'defaultValue is not JSON');
    out.defaultValue = f.defaultValue;
  }

  switch (f.type) {
    case 'text':
    case 'textarea':
      if (f.hasMany) out.hasMany = true;
      if (f.type === 'text' && f.custom?.studio?.appearance === 'color') out.appearance = 'color';
      if (f.type === 'textarea' && f.custom?.studio?.appearance === 'code') out.appearance = 'code';
      if (f.minLength !== undefined) out.minLength = f.minLength;
      if (f.maxLength !== undefined) out.maxLength = f.maxLength;
      break;
    case 'number':
      if (f.hasMany) out.hasMany = true;
      if (f.min !== undefined) out.min = f.min;
      if (f.max !== undefined) out.max = f.max;
      break;
    case 'checkbox':
      break;
    case 'select':
    case 'radio':
      out.options = options(f.options ?? [], path);
      if (f.hasMany) out.hasMany = true;
      if (f.custom?.studio?.appearance === 'buttons') out.appearance = 'buttons';
      if (typeof f.custom?.studio?.emptyLabel === 'string') {
        out.emptyLabel = f.custom.studio.emptyLabel;
      }
      break;
    case 'date':
      if (admin.date?.pickerAppearance) out.pickerAppearance = admin.date.pickerAppearance;
      break;
    case 'upload':
    case 'relationship':
      out.relationTo = f.relationTo;
      if (f.hasMany) out.hasMany = true;
      if (f.filterOptions !== undefined) {
        const relatesToSite = [f.relationTo].flat().some((slug: string) => siteScoped.has(slug));
        const recorded = f.custom?.studio?.filterOptions;
        if (typeof f.filterOptions === 'function' && relatesToSite) {
          // The multi-tenant plugin's wrapper: same site only, plus our query if there is one.
          out.sameSite = true;
          if (recorded !== undefined) out.filterOptions = recorded;
        } else if (typeof f.filterOptions === 'function' || !isPlainJson(f.filterOptions)) {
          throw new StudioSchemaError(path, 'filterOptions must be a plain query');
        } else {
          out.filterOptions = f.filterOptions;
        }
      }
      break;
    case 'array':
      out.fields = serializeFields(f.fields, path, collectBlock, siteScoped);
      if (f.minRows !== undefined) out.minRows = f.minRows;
      if (f.maxRows !== undefined) out.maxRows = f.maxRows;
      if (f.labels) {
        out.labels = {
          singular: text(f.labels.singular, path, 'label'),
          plural: text(f.labels.plural, path, 'label'),
        };
      }
      break;
    case 'blocks': {
      const { slugs, inline } = blocksOf(f);
      inline.forEach(collectBlock);
      out.blocks = slugs;
      if (f.minRows !== undefined) out.minRows = f.minRows;
      if (f.maxRows !== undefined) out.maxRows = f.maxRows;
      break;
    }
    case 'group':
    case 'row':
      out.fields = serializeFields(f.fields, f.name ? path : parent, collectBlock, siteScoped);
      if (f.custom?.studio?.section === 'layoutStyle') out.section = 'layoutStyle';
      break;
    case 'collapsible':
      out.fields = serializeFields(f.fields, parent, collectBlock, siteScoped);
      if (admin.initCollapsed) out.initCollapsed = true;
      if (f.custom?.studio?.section === 'layoutStyle') out.section = 'layoutStyle';
      break;
    case 'tabs':
      out.tabs = f.tabs.map((tab: any) => {
        const tabPath = tab.name ? (parent ? `${parent}.${tab.name}` : tab.name) : parent;
        const result: StudioTab = {
          fields: serializeFields(tab.fields, tabPath, collectBlock, siteScoped),
        };
        if (tab.name) result.name = tab.name;
        const label = text(tab.label, tabPath, 'label');
        if (label) result.label = label;
        const tabDescription = text(tab.description, tabPath, 'description');
        if (tabDescription) result.description = tabDescription;
        if (tab.admin?.condition) {
          const rule = showRuleOf(tab.admin.condition);
          if (!rule) throw new StudioSchemaError(tabPath, 'tab condition is a function');
          result.showWhen = rule;
        }
        return result;
      });
      break;
    case 'richText': {
      const blocks = f.custom?.studio?.blocks;
      if (!Array.isArray(blocks)) {
        throw new StudioSchemaError(path, 'rich text not built with richText() (no studio.blocks)');
      }
      out.blocks = blocks;
      if (f.custom?.studio?.tableOnly === true) out.tableOnly = true;
      break;
    }
    default:
      throw new StudioSchemaError(path, `field type "${f.type}" has no studio editor`);
  }
  return out;
}

/** The studio schema of a sanitized Payload config. */
export function buildStudioSchema(config: SanitizedConfig): StudioSchema {
  const pages = config.collections.find((collection) => collection.slug === 'pages');
  if (!pages) throw new Error('No pages collection');

  const blockConfigs = new Map<string, Block>();
  const collect = (block: Block) => {
    if (!blockConfigs.has(block.slug)) blockConfigs.set(block.slug, block);
  };
  (config.blocks ?? []).forEach(collect);

  // Collections the multi-tenant plugin scopes by site: they have a `site` relation to sites.
  const siteScoped = new Set<string>(
    config.collections
      .filter((collection) =>
        collection.fields.some(
          (field) => 'name' in field && field.name === 'site' && field.type === 'relationship',
        ),
      )
      .map((collection) => collection.slug),
  );
  const pageFields = serializeFields(pages.fields, '', collect, siteScoped);
  // Authors are edited in the studio too (studio-editor-in-content.md §7).
  const authors = config.collections.find((collection) => collection.slug === 'authors');
  if (!authors) throw new Error('No authors collection');
  const authorFields = serializeFields(authors.fields, '', collect, siteScoped);
  // And the site's settings (Settings, §8).
  const settings = config.collections.find((collection) => collection.slug === 'site-settings');
  if (!settings) throw new Error('No site-settings collection');
  const settingsFields = serializeFields(settings.fields, '', collect, siteScoped);
  const blocks: Record<string, StudioBlock> = {};
  // Serializing a block can find more inline blocks: keep going until none are new.
  for (let done = 0; done < blockConfigs.size;) {
    const all = [...blockConfigs.values()];
    for (const block of all.slice(done)) {
      blocks[block.slug] = {
        slug: block.slug,
        labels: {
          singular: text(block.labels?.singular, block.slug, 'label') ?? block.slug,
          plural: text(block.labels?.plural, block.slug, 'label') ?? block.slug,
        },
        fields: serializeFields(block.fields, `blocks.${block.slug}`, collect, siteScoped),
      };
    }
    done = all.length;
  }

  // The collections fields point to, so the studio's pickers need no per-collection code.
  const targets = new Set<string>();
  JSON.stringify({ pageFields, authorFields, settingsFields, blocks }, (key, value: unknown) => {
    if (key === 'relationTo') [value].flat().forEach((slug) => targets.add(String(slug)));
    return value;
  });
  const collections: Record<string, StudioCollection> = {};
  for (const slug of [...targets].sort()) {
    const collection = config.collections.find((item) => item.slug === slug);
    if (!collection) throw new StudioSchemaError(slug, 'relationTo names an unknown collection');
    collections[slug] = {
      slug,
      labels: {
        singular: text(collection.labels?.singular, slug, 'label') ?? slug,
        plural: text(collection.labels?.plural, slug, 'label') ?? slug,
      },
      useAsTitle: collection.admin?.useAsTitle ?? 'id',
      upload: Boolean(collection.upload),
      siteScoped: siteScoped.has(slug),
    };
  }

  const body = {
    pages: pageFields,
    authors: authorFields,
    siteSettings: settingsFields,
    blocks,
    collections,
  };
  const version = createHash('sha256').update(JSON.stringify(body)).digest('hex').slice(0, 16);
  return { version, ...body };
}
