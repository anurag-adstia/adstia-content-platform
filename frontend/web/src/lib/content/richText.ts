type Node = { type?: string; tag?: unknown; text?: unknown; children?: Node[] };

const textOf = (node: Node): string =>
  typeof node.text === 'string' ? node.text : (node.children ?? []).map(textOf).join('');

/**
 * Text of the first top-level h2 in a Lexical rich-text value, or null. The table of contents
 * uses it as a section's title (as getSectionHeading did for Storyblok rich text).
 */
export const richTextHeading = (value: unknown): string | null => {
  const nodes = (value as { root?: { children?: Node[] } } | null | undefined)?.root?.children;
  const heading = nodes?.find((node) => node.type === 'heading' && node.tag === 'h2');
  return heading ? textOf(heading) : null;
};

/** True when a rich-text value has any content (Payload stores an empty editor as null). */
export const hasRichText = (value: unknown): boolean =>
  Boolean(
    (value as { root?: { children?: unknown[] } } | null | undefined)?.root?.children?.length,
  );

/**
 * All the text of a rich-text value, concatenated without separators (as Storyblok's
 * extractTextFromRichText did, so structured-data descriptions stay the same).
 */
export const richTextPlainText = (value: unknown): string =>
  ((value as { root?: { children?: Node[] } } | null | undefined)?.root?.children ?? [])
    .map(textOf)
    .join('');
