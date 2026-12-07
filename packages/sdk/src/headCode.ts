import { parse } from 'node-html-parser';

/**
 * A site's custom head code (site settings → Head): HTML a site admin pastes, such as a
 * verification tag or a widget's script. Only head elements are kept; the CMS refuses anything
 * else on publish, and the web app renders what is kept into every page's <head>.
 */

/** Elements allowed in the custom head code. */
export const HEAD_CODE_TAGS = ['script', 'meta', 'link', 'style', 'noscript'] as const;
export type HeadCodeTag = (typeof HEAD_CODE_TAGS)[number];

export interface HeadElement {
  tag: HeadCodeTag;
  /** Attributes as written, names in lower case; a bare attribute (async) has "". */
  attributes: Record<string, string>;
  /** Raw content of a script, style or noscript; empty for meta and link. */
  content: string;
}

export interface ParsedHeadCode {
  elements: HeadElement[];
  /** What cannot go in the head: other tags ("<div>") and loose text. */
  refused: string[];
}

const isHeadTag = (tag: string): tag is HeadCodeTag =>
  (HEAD_CODE_TAGS as readonly string[]).includes(tag);

/** Splits the head code into head elements, and lists what cannot be kept. */
export function parseHeadCode(html: string | null | undefined): ParsedHeadCode {
  const result: ParsedHeadCode = { elements: [], refused: [] };
  if (!html?.trim()) return result;
  const root = parse(html, {
    comment: false,
    blockTextElements: { script: true, style: true, noscript: true },
  });
  for (const node of root.childNodes) {
    if (node.nodeType === 3) {
      const text = node.rawText.trim();
      if (text) result.refused.push(`text "${text.length > 30 ? `${text.slice(0, 30)}…` : text}"`);
      continue;
    }
    if (node.nodeType !== 1) continue;
    const element = node as unknown as {
      rawTagName: string;
      attributes: Record<string, string>;
      innerHTML: string;
    };
    const tag = element.rawTagName.toLowerCase();
    if (!isHeadTag(tag)) {
      if (!result.refused.includes(`<${tag}>`)) result.refused.push(`<${tag}>`);
      continue;
    }
    const attributes: Record<string, string> = {};
    for (const [name, value] of Object.entries(element.attributes)) {
      attributes[name.toLowerCase()] = value;
    }
    const content = tag === 'meta' || tag === 'link' ? '' : element.innerHTML;
    result.elements.push({ tag, attributes, content });
  }
  return result;
}

/** The CMS field check: true, or what to remove. */
export const validateHeadCode = (value: unknown): true | string => {
  if (typeof value !== 'string') return true;
  const { refused } = parseHeadCode(value);
  return refused.length
    ? `Only <script>, <meta>, <link>, <style> and <noscript> can go in the head. Remove: ${refused.join(', ')}.`
    : true;
};
