import { parseHeadCode, type HeadElement } from '@adstia/sdk/head-code';
import { createElement } from 'react';

/**
 * The site's own head entries (site settings → Head): meta tags, then the custom head code.
 * The CMS only lets head elements through (parseHeadCode); here they become React elements.
 */

type MetaTag = { attribute?: string | null; key?: string | null; content?: string | null };

/** HTML attribute names React spells differently. */
const REACT_NAMES: Record<string, string> = {
  class: 'className',
  for: 'htmlFor',
  charset: 'charSet',
  crossorigin: 'crossOrigin',
  fetchpriority: 'fetchPriority',
  'http-equiv': 'httpEquiv',
  hreflang: 'hrefLang',
  imagesizes: 'imageSizes',
  imagesrcset: 'imageSrcSet',
  nomodule: 'noModule',
  referrerpolicy: 'referrerPolicy',
  tabindex: 'tabIndex',
};

/** Attributes that are on when present, whatever their value. */
const BOOLEAN = new Set(['async', 'defer', 'nomodule']);

/**
 * React props for an element's attributes. Inline event handlers (onload="…") and style
 * strings cannot be passed to React, so they are left out.
 */
export function propsOf(attributes: HeadElement['attributes']): Record<string, string | boolean> {
  const props: Record<string, string | boolean> = {};
  for (const [name, value] of Object.entries(attributes)) {
    if (name.startsWith('on') || name === 'style') continue;
    props[REACT_NAMES[name] ?? name] = BOOLEAN.has(name) ? true : value;
  }
  return props;
}

export function HeadCode({
  metaTags,
  customCode,
  includeCode,
}: {
  metaTags?: MetaTag[] | null;
  customCode?: string | null;
  /** False in the studio preview: third-party scripts stay out of the editor. */
  includeCode: boolean;
}) {
  const metas = (metaTags ?? []).filter(
    (tag): tag is Required<{ [K in keyof MetaTag]: string }> =>
      Boolean(tag.attribute && tag.key && tag.content),
  );
  const elements = includeCode ? parseHeadCode(customCode).elements : [];
  return (
    <>
      {metas.map((tag, index) =>
        createElement('meta', {
          key: `meta-${index}`,
          [REACT_NAMES[tag.attribute] ?? tag.attribute]: tag.key,
          content: tag.content,
        }),
      )}
      {elements.map(({ tag, attributes, content }, index) =>
        createElement(tag, {
          key: `code-${index}`,
          ...propsOf(attributes),
          ...(content ? { dangerouslySetInnerHTML: { __html: content } } : {}),
        }),
      )}
    </>
  );
}
