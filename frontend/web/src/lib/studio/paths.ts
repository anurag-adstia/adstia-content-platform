/**
 * Where each block of a page lives in the document, as the path the studio addresses it by
 * (studio.md §4.2): "sections.2", "contentSections.0.contentSection.3.items.1", and for a block
 * embedded in rich text "<rich text path>#<block id>". Keyed by the block's own object, so
 * BlockRenderer finds the path of the block it is given with no changes to container blocks.
 *
 * Documents other than the page (a populated carrier page, an author, a media file) are not
 * entered: their blocks belong to another document and are not edited here.
 */
export function collectBlockPaths(doc: unknown): WeakMap<object, string> {
  const paths = new WeakMap<object, string>();
  const join = (path: string, key: string | number) => (path ? `${path}.${key}` : String(key));

  // A populated document: documents have numeric ids, block and array rows string ids. (A
  // populated reference may carry only a few fields, so its shape cannot be relied on.)
  const isDocument = (value: Record<string, unknown>) => typeof value.id === 'number';
  const isLexical = (value: Record<string, unknown>) =>
    typeof value.root === 'object' && (value.root as { type?: unknown } | null)?.type === 'root';

  const walkLexical = (node: unknown, field: string) => {
    if (!node || typeof node !== 'object') return;
    const lexical = node as { type?: unknown; fields?: unknown; children?: unknown };
    const fields = lexical.fields as Record<string, unknown> | undefined;
    if (lexical.type === 'block' && fields && typeof fields.blockType === 'string') {
      const path = `${field}#${String(fields.id ?? '')}`;
      paths.set(fields, path);
      walk(fields, path);
    }
    if (Array.isArray(lexical.children))
      lexical.children.forEach((child) => walkLexical(child, field));
  };

  const walk = (value: unknown, path: string): void => {
    if (!value || typeof value !== 'object') return;
    if (Array.isArray(value)) {
      value.forEach((item, index) => {
        // A hasMany relationship: populated documents, not this page's content.
        if (item && typeof item === 'object' && isDocument(item as Record<string, unknown>)) return;
        if (
          item &&
          typeof item === 'object' &&
          typeof (item as { blockType?: unknown }).blockType === 'string'
        ) {
          paths.set(item, join(path, index));
        }
        walk(item, join(path, index));
      });
      return;
    }
    const record = value as Record<string, unknown>;
    if (isLexical(record)) {
      walkLexical(record.root, path);
      return;
    }
    for (const [key, child] of Object.entries(record)) {
      if (key === 'blockType' || key === 'id') continue;
      if (
        child &&
        typeof child === 'object' &&
        !Array.isArray(child) &&
        isDocument(child as Record<string, unknown>)
      ) {
        continue;
      }
      walk(child, join(path, key));
    }
  };

  // The page itself is a document: walk its fields, not past it.
  if (doc && typeof doc === 'object') {
    for (const [key, child] of Object.entries(doc as Record<string, unknown>)) {
      if (
        child &&
        typeof child === 'object' &&
        !Array.isArray(child) &&
        isDocument(child as Record<string, unknown>)
      ) {
        continue;
      }
      walk(child, key);
    }
  }
  return paths;
}
