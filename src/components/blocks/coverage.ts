import { blockRegistry } from "./registry";

/** A populated relationship (another document): its blocks belong to that document, not the page. */
const isDocument = (value: object) => "createdAt" in value && "updatedAt" in value;

/**
 * Block types used by a document that have no native renderer yet: in its blocks fields, in
 * groups and arrays, and embedded in rich text (Lexical block nodes keep their data under
 * `fields`, which carries `blockType`). Populated relationships are not descended into.
 *
 * Templates use it to fall back to the Storyblok converter instead of rendering a page with
 * blocks missing (design doc §6, rollout).
 */
export const findUnrenderedBlocks = (doc: object): string[] => {
  const missing = new Set<string>();
  const visit = (value: unknown, isRoot = false) => {
    if (!value || typeof value !== "object") return;
    if (Array.isArray(value)) {
      value.forEach((item) => visit(item));
      return;
    }
    if (!isRoot && isDocument(value)) return;
    const { blockType } = value as { blockType?: unknown };
    if (typeof blockType === "string" && !(blockType in blockRegistry)) missing.add(blockType);
    Object.values(value).forEach((child) => visit(child));
  };
  visit(doc, true);
  return [...missing].sort();
};
