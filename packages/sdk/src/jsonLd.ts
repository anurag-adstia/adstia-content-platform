import { parse } from 'node-html-parser';

/**
 * A page's extra structured data (pages → SEO → Extra structured data): JSON-LD an editor pastes,
 * such as a HowTo or a VideoObject. It is data, not code: the CMS refuses what is not JSON-LD,
 * and the website writes what is kept as `application/ld+json`, which browsers never run.
 *
 * Accepted: plain JSON (an object, or a list of objects), or the same wrapped in one or more
 * `<script type="application/ld+json">` tags, as schema generators give it.
 */

/** Longest text accepted: a page's JSON-LD is a few kilobytes; more is a pasting mistake. */
export const JSON_LD_MAX = 50_000;

type JsonObject = Record<string, unknown>;

export interface ParsedJsonLd {
  /** The schema.org objects, each with its `@context`. */
  items: JsonObject[];
  /** Why the text cannot be used, for the editor; null when it can (or is empty). */
  error: string | null;
}

const isObject = (value: unknown): value is JsonObject =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const LD_JSON = /^application\/ld\+json$/i;

/** The JSON texts: the whole text, or each `<script type="application/ld+json">`'s content. */
function jsonTexts(text: string): { texts: string[]; error: string | null } {
  if (!text.startsWith('<')) return { texts: [text], error: null };
  const root = parse(text, { comment: false, blockTextElements: { script: true } });
  const texts: string[] = [];
  for (const node of root.childNodes) {
    if (node.nodeType === 3) {
      if (node.rawText.trim())
        return { texts, error: 'Only JSON-LD can go here: remove the text around it.' };
      continue;
    }
    if (node.nodeType !== 1) continue;
    const element = node as unknown as {
      rawTagName: string;
      attributes: Record<string, string>;
      innerHTML: string;
    };
    const type = Object.entries(element.attributes).find(([name]) => name.toLowerCase() === 'type');
    if (element.rawTagName.toLowerCase() !== 'script' || !type || !LD_JSON.test(type[1].trim())) {
      return {
        texts,
        error:
          'Only JSON-LD can go here (plain JSON, or <script type="application/ld+json">). For other code, use Page head code.',
      };
    }
    texts.push(element.innerHTML);
  }
  return { texts, error: null };
}

/** Reads the extra structured data: its schema.org objects, or why it cannot be used. */
export function parseJsonLd(value: string | null | undefined): ParsedJsonLd {
  const text = value?.trim() ?? '';
  if (!text) return { items: [], error: null };
  if (text.length > JSON_LD_MAX) {
    return { items: [], error: `Too long (${text.length} characters; at most ${JSON_LD_MAX}).` };
  }
  const { texts, error } = jsonTexts(text);
  if (error) return { items: [], error };
  const items: JsonObject[] = [];
  for (const json of texts) {
    let data: unknown;
    try {
      data = JSON.parse(json);
    } catch (cause) {
      const detail = cause instanceof Error ? cause.message : String(cause);
      return { items: [], error: `Not valid JSON: ${detail}` };
    }
    for (const item of Array.isArray(data) ? data : [data]) {
      if (!isObject(item)) {
        return { items: [], error: 'Each item must be a JSON object ({ … }).' };
      }
      if (!('@type' in item) && !('@graph' in item)) {
        return { items: [], error: 'Each item needs an "@type", e.g. "HowTo" or "VideoObject".' };
      }
      items.push({ '@context': 'https://schema.org', ...item });
    }
  }
  return { items, error: null };
}

/** The CMS field check: true, or what is wrong. */
export const validateJsonLd = (value: unknown): true | string => {
  if (typeof value !== 'string') return true;
  return parseJsonLd(value).error ?? true;
};
