import type { StudioField } from '@adstia/sdk';

import {
  AI_ASSIST_ACTIONS,
  AI_TONES,
  META_DESCRIPTION_MAX,
  META_TITLE_MAX,
  type AiAssistAction,
  type AiAssistRequest,
  type AiTone,
} from './types';

/**
 * ✨ on text fields (docs/architecture/studio-ai.md §5): which fields get it, their length
 * limits, the server's check of a request, and the tidying of answers. Shared by the browser
 * and the server, so no server-only imports here.
 */

type Checked<T> = { ok: true; value: T } | { ok: false; message: string };

/**
 * Text fields that hold data, not prose: AI must not reword them. Matched on the words of the
 * field's name ("ctaUrl" → cta, url; "clarityProjectId" → clarity, project, id).
 */
const DATA_WORDS = new Set([
  'url',
  'href',
  'link',
  'path',
  'slug',
  'anchor',
  'id',
  'email',
  'phone',
  'telephone',
  'postal',
  'address',
  'street',
  'region',
  'locality',
  'country',
  'area',
  'date',
  'code',
  'tag',
  'tags',
  'symbol',
  'variation',
  'language',
  'contact',
  'name',
  'aria',
  'class',
  'color',
  'icon',
]);

const wordsOf = (name: string) =>
  name
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .toLowerCase()
    .split(/[\s_-]+/);

const isDataField = (name: string) => wordsOf(name).some((word) => DATA_WORDS.has(word));

/** A heading-like field: its name ends in heading, title or headline (not the SEO title). */
export const isHeadingField = (name: string) =>
  !name.startsWith('meta') && /^(heading|title|headline)$/.test(wordsOf(name).at(-1) ?? '');

/** Whether ✨ is offered on this field (pages and authors only: the caller decides that). */
export function assistable(
  field: StudioField,
  path: string,
  collection: 'pages' | 'authors',
): boolean {
  if (field.readOnly || field.hidden || field.system || !field.name) return false;
  if (field.type === 'text' ? field.hasMany : field.type !== 'textarea') return false;
  // Code (structured data, head code) is not prose to write.
  if (field.appearance === 'code') return false;
  // The page's name is prose (its title); any other name is a person's, a file's or a company's.
  if (field.name === 'name') return collection === 'pages' && path === 'name';
  // A table cell or similar: data, however it reads.
  if (field.name === 'value') return false;
  return !isDataField(field.name);
}

/** The length an answer should keep to: the field's own limit, else the SEO advice. */
export function lengthLimitOf(
  field: Pick<StudioField, 'name' | 'maxLength'>,
): { max: number; hard: boolean } | null {
  if (field.maxLength !== undefined) return { max: field.maxLength, hard: true };
  if (field.name === 'metaTitle') return { max: META_TITLE_MAX, hard: false };
  if (field.name === 'metaDescription') return { max: META_DESCRIPTION_MAX, hard: false };
  return null;
}

/** Whether an action needs text in the field to work on. */
export const needsText = (action: AiAssistAction) => action !== 'write';

const TEXT_MAX = 5000;
const SHORT_MAX = 200;
const LONG_MAX = 500;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const str = (value: unknown, max: number) =>
  typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, max) : '';

/** The request as the browser sent it, checked on the server before any provider sees it. */
export function checkAssist(input: unknown): Checked<AiAssistRequest> {
  if (!isRecord(input) || !isRecord(input.field) || !isRecord(input.page)) {
    return { ok: false, message: 'Bad request.' };
  }
  const action = String(input.action);
  if (!(AI_ASSIST_ACTIONS as readonly string[]).includes(action)) {
    return { ok: false, message: 'Bad request.' };
  }
  const multiline = input.field.multiline === true;
  // Line breaks matter in a textarea; elsewhere they are spaces.
  const text =
    typeof input.text === 'string'
      ? multiline
        ? input.text.trim().slice(0, TEXT_MAX)
        : str(input.text, TEXT_MAX)
      : '';
  if (needsText(action as AiAssistAction) && !text) {
    return { ok: false, message: 'Type some text first, or use Write from page.' };
  }
  const name = str(input.field.name, 60);
  if (!name) return { ok: false, message: 'Bad request.' };
  const maxLength =
    typeof input.field.maxLength === 'number' &&
    Number.isSafeInteger(input.field.maxLength) &&
    input.field.maxLength > 0
      ? input.field.maxLength
      : undefined;
  const tone = (AI_TONES as readonly string[]).includes(String(input.tone))
    ? (input.tone as AiTone)
    : AI_TONES[0];
  return {
    ok: true,
    value: {
      action: action as AiAssistAction,
      ...(action === 'tone' ? { tone } : {}),
      text,
      field: {
        name,
        label: str(input.field.label, SHORT_MAX) || name,
        multiline,
        ...(maxLength ? { maxLength } : {}),
      },
      place: str(input.place, SHORT_MAX),
      page: {
        name: str(input.page.name, SHORT_MAX),
        type: str(input.page.type, SHORT_MAX),
        heading: str(input.page.heading, SHORT_MAX),
        description: str(input.page.description, LONG_MAX),
      },
    },
  };
}

/** At most three different, non-empty answers that differ from the text the field has now. */
export function tidyOptions(options: unknown, current: string, multiline: boolean): string[] {
  if (!Array.isArray(options)) return [];
  const now = current.trim();
  const seen = new Set<string>();
  const out: string[] = [];
  for (const option of options) {
    if (typeof option !== 'string') continue;
    const text = multiline ? option.trim() : option.replace(/\s+/g, ' ').trim();
    if (!text || text === now || seen.has(text)) continue;
    seen.add(text);
    out.push(text);
    if (out.length === 3) break;
  }
  return out;
}
