/**
 * Messages between the studio and the page preview in its iframe (studio.md §4.2). Each side
 * posts with the other's exact origin as target and ignores messages from any other origin;
 * `parse…` also rejects anything not shaped like a message of this protocol.
 *
 * A block is addressed by its Payload field path ("layout.3", "layout.3.carrierCard.1"; a block
 * embedded in rich text: "<rich text field path>#<block id>"), the same path the studio's form
 * state and Payload's validation errors use.
 */

/**
 * Something selectable in the preview: a block (`name` is its block type), or an area of the
 * page that is a field rather than a block, such as the hero group or a row of section groups
 * (`name` is its label).
 */
export interface PreviewBlock {
  path: string;
  kind: 'block' | 'field';
  name: string;
}

/** Sent by the preview (web) to the studio. */
export type PreviewMessage =
  | { source: 'adstia-preview'; type: 'ready'; pageId: number; blocks: PreviewBlock[] }
  | { source: 'adstia-preview'; type: 'hover'; block: PreviewBlock | null }
  | { source: 'adstia-preview'; type: 'select'; block: PreviewBlock }
  /** "+" above (`before`) or below (`after`) a block in a blocks field: add a block there. */
  | { source: 'adstia-preview'; type: 'insert'; path: string; where: 'before' | 'after' }
  /**
   * A link was clicked: the studio opens it (studio.md §4.2). The page's own links come as a
   * path, with the editor opening that page; other http(s) links as an absolute URL, opened in
   * a new tab (the preview's sandbox cannot open one).
   */
  | { source: 'adstia-preview'; type: 'link'; href: string };

/** Sent by the studio to the preview. */
export type StudioMessage =
  | { source: 'adstia-studio'; type: 'select'; path: string | null }
  | { source: 'adstia-studio'; type: 'refresh' };

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

const isBlock = (value: unknown): value is PreviewBlock =>
  isRecord(value) &&
  typeof value.path === 'string' &&
  (value.kind === 'block' || value.kind === 'field') &&
  typeof value.name === 'string';

/** A preview message, or null for anything else. */
export function parsePreviewMessage(data: unknown): PreviewMessage | null {
  if (!isRecord(data) || data.source !== 'adstia-preview') return null;
  switch (data.type) {
    case 'ready':
      return typeof data.pageId === 'number' &&
        Array.isArray(data.blocks) &&
        data.blocks.every(isBlock)
        ? (data as PreviewMessage)
        : null;
    case 'hover':
      return data.block === null || isBlock(data.block) ? (data as PreviewMessage) : null;
    case 'select':
      return isBlock(data.block) ? (data as PreviewMessage) : null;
    case 'insert':
      return typeof data.path === 'string' &&
        /\.(0|[1-9]\d*)$/.test(data.path) &&
        (data.where === 'before' || data.where === 'after')
        ? { source: 'adstia-preview', type: 'insert', path: data.path, where: data.where }
        : null;
    case 'link':
      return typeof data.href === 'string' && linkHref(data.href)
        ? { source: 'adstia-preview', type: 'link', href: data.href }
        : null;
    default:
      return null;
  }
}

const HREF_MAX = 2048;

/**
 * Whether a clicked link may be passed on: a path on the site ("/car-insurance", not "//host")
 * or an absolute http(s) URL. Anything else (javascript:, data:, mailto:) is dropped.
 */
export function linkHref(href: string): boolean {
  if (!href || href.length > HREF_MAX || /[\s\\]/.test(href)) return false;
  if (href.startsWith('/')) return !href.startsWith('//');
  try {
    const url = new URL(href);
    return url.protocol === 'https:' || url.protocol === 'http:';
  } catch {
    return false;
  }
}

/** A studio message, or null for anything else. */
export function parseStudioMessage(data: unknown): StudioMessage | null {
  if (!isRecord(data) || data.source !== 'adstia-studio') return null;
  if (data.type === 'refresh') return { source: 'adstia-studio', type: 'refresh' };
  if (data.type === 'select' && (data.path === null || typeof data.path === 'string')) {
    return { source: 'adstia-studio', type: 'select', path: data.path };
  }
  return null;
}
