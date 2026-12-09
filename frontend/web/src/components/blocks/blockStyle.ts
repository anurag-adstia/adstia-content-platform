import type { BLOCK_HIDE_ON, BLOCK_SPACES } from '@adstia/blocks';

/**
 * The Style section of every block (studio-admin.md §26). Space above and below set the block's
 * own top and bottom margin (so None removes the margin it had), Hide on hides it below or from
 * 768px, and the anchor becomes the id links jump to. A block with no style renders exactly as
 * before, without a wrapper.
 */
export type BlockStyle = {
  spaceAbove?: (typeof BLOCK_SPACES)[number] | null;
  spaceBelow?: (typeof BLOCK_SPACES)[number] | null;
  hideOn?: (typeof BLOCK_HIDE_ON)[number] | null;
  anchor?: string | null;
};

// Written out in full so Tailwind finds the classes.
const ABOVE = {
  none: '[&>*:first-child]:mt-0!',
  small: '[&>*:first-child]:mt-4!',
  medium: '[&>*:first-child]:mt-8!',
  large: '[&>*:first-child]:mt-16!',
} as const;
const BELOW = {
  none: '[&>*:last-child]:mb-0!',
  small: '[&>*:last-child]:mb-4!',
  medium: '[&>*:last-child]:mb-8!',
  large: '[&>*:last-child]:mb-16!',
} as const;
const HIDE = { phone: 'max-md:hidden', desktop: 'md:hidden' } as const;

/** The wrapper's props, or null when the block has no style set. */
export function blockStyleProps(
  style: BlockStyle | null | undefined,
): { id?: string; className?: string } | null {
  if (!style) return null;
  const id = style.anchor?.trim().replace(/^#+/, '') || undefined;
  const classes = [
    style.spaceAbove && ABOVE[style.spaceAbove],
    style.spaceBelow && BELOW[style.spaceBelow],
    style.hideOn && HIDE[style.hideOn],
  ].filter(Boolean);
  if (!id && !classes.length) return null;
  return { id, className: classes.length ? classes.join(' ') : undefined };
}
