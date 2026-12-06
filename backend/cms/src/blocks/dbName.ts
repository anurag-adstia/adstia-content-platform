/**
 * Postgres identifiers (table and enum names) max out at 63 characters, and Payload builds
 * them from the full field path: collection + versions + block + group + field. With deeply
 * nested Storyblok-shaped content some default names go over, so we shorten them here.
 */

const MAX_IDENTIFIER_LENGTH = 63;

/** Small deterministic string hash (FNV-1a, 32-bit), base36. */
const hash = (value: string) => {
  let h = 0x811c9dc5;
  for (let i = 0; i < value.length; i++) {
    h ^= value.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(36);
};

/**
 * Returns `name` unchanged if it fits; otherwise truncates it and appends a hash of the full
 * name, so different long names stay distinct and the result is stable between runs.
 */
export const fitIdentifier = (name: string) => {
  if (name.length <= MAX_IDENTIFIER_LENGTH) return name;
  const suffix = `_${hash(name)}`;
  return name.slice(0, MAX_IDENTIFIER_LENGTH - suffix.length) + suffix;
};

/**
 * Short per-collection table name for a block. Must be a function: a plain string would make
 * every collection share one table for the block, with a foreign key to only one of them.
 */
export const blockDbName =
  (short: string) =>
  ({ tableName = '' }: { tableName?: string }) =>
    fitIdentifier(`${tableName}_b_${short}`);

/** enumName for a select field nested deep inside blocks/groups. */
export const fittedEnumName =
  (field: string) =>
  ({ tableName = '' }: { tableName?: string }) =>
    fitIdentifier(`enum_${tableName}_${field}`);
