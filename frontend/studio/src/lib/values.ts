/**
 * Reading and changing the page's values by Payload field path ("heroSection.heading",
 * "pageSection.0.innerSection.1.title", "…items.0.content#<block id>.heading"), without changing
 * the original: every change returns a new value that shares the untouched parts, so React sees
 * what changed and the original stays as loaded.
 */

type Data = Record<string, unknown>;

const isRecord = (value: unknown): value is Data =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

interface Segment {
  key: string;
  /** "content#abc": the block with id "abc" embedded in the rich text at `content`. */
  embedded?: string;
}

export const segmentsOf = (path: string): Segment[] =>
  path.split('.').map((segment) => {
    const hash = segment.indexOf('#');
    return hash === -1
      ? { key: segment }
      : { key: segment.slice(0, hash), embedded: segment.slice(hash + 1) };
  });

/** The top-level field a path is in: "heroSection.heading" → "heroSection". */
export const topKeyOf = (path: string) => segmentsOf(path)[0]!.key;

const child = (container: unknown, key: string): unknown => {
  if (Array.isArray(container)) return /^\d+$/.test(key) ? container[Number(key)] : undefined;
  return isRecord(container) ? container[key] : undefined;
};

/** Replaces `fields` of the embedded block `id` in a Lexical value; null if it is not there. */
function replaceEmbedded(
  richText: unknown,
  id: string,
  update: (fields: Data) => Data,
): Data | null {
  let found = false;
  const walk = (node: unknown): unknown => {
    if (!isRecord(node) || found) return node;
    if (node.type === 'block' && isRecord(node.fields) && node.fields.id === id) {
      found = true;
      return { ...node, fields: update(node.fields) };
    }
    if (!Array.isArray(node.children)) return node;
    const children = node.children.map(walk);
    return children.some((item, index) => item !== (node.children as unknown[])[index])
      ? { ...node, children }
      : node;
  };
  if (!isRecord(richText)) return null;
  const root = walk(richText.root);
  return found ? { ...richText, root } : null;
}

function embeddedFields(richText: unknown, id: string): Data | undefined {
  let found: Data | undefined;
  const walk = (node: unknown) => {
    if (!isRecord(node) || found) return;
    if (node.type === 'block' && isRecord(node.fields) && node.fields.id === id) {
      found = node.fields;
      return;
    }
    if (Array.isArray(node.children)) node.children.forEach(walk);
  };
  if (isRecord(richText)) walk(richText.root);
  return found;
}

/** The value at `path`, or undefined. */
export function getIn(data: unknown, path: string): unknown {
  let current = data;
  for (const { key, embedded } of segmentsOf(path)) {
    current = child(current, key);
    if (embedded !== undefined) current = embeddedFields(current, embedded);
    if (current === undefined) return undefined;
  }
  return current;
}

/**
 * A copy of `data` with `value` at `path`. Missing groups on the way are created (a group that
 * was never saved is absent); missing array rows and embedded blocks are an error, since
 * writing into them would invent content.
 */
export function setIn<T>(data: T, path: string, value: unknown): T {
  const segments = segmentsOf(path);
  const write = (container: unknown, index: number): unknown => {
    const { key, embedded } = segments[index]!;
    const last = index === segments.length - 1;

    if (Array.isArray(container)) {
      if (!/^\d+$/.test(key) || Number(key) >= container.length) {
        throw new Error(`No row ${key} at "${path}"`);
      }
      const copy = [...container];
      copy[Number(key)] = last ? value : write(copy[Number(key)], index + 1);
      return copy;
    }

    const record = isRecord(container) ? container : {};
    if (embedded !== undefined) {
      const replaced = replaceEmbedded(record[key], embedded, (fields) => {
        if (last) {
          if (!isRecord(value)) throw new Error(`An embedded block must be an object: "${path}"`);
          return value;
        }
        return write(fields, index + 1) as Data;
      });
      if (!replaced) throw new Error(`No embedded block ${embedded} at "${path}"`);
      return { ...record, [key]: replaced };
    }
    return { ...record, [key]: last ? value : write(record[key], index + 1) };
  };
  return write(data, 0) as T;
}
