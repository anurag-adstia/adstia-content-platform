import type { BlockRegistry } from "./types";

/**
 * Native renderers for CMS blocks. Each one keeps the markup and CSS classes of its
 * Storyblok counterpart in components/bloks, so the site looks the same.
 *
 * Empty at first: blocks are added as the templates that use them are ported.
 */
export const blockRegistry: BlockRegistry = {};
