import { safeHref } from '@adstia/blocks';

import { docPath } from './paths';

export { safeHref };

/** The shape of the `linkField` group (src/payload/fields/link.ts). */
export type LinkValue = {
  type?: 'reference' | 'custom' | null;
  newTab?: boolean | null;
  reference?: { relationTo: string; value: unknown } | null;
  url?: string | null;
  anchor?: string | null;
};

/**
 * href for a link field. Same contract as the old getStoryblokHref: "#" when there is no
 * usable target. Two deliberate differences: the homepage is "/" (Storyblok gave "/home"),
 * and an anchor set by the editor is appended (Storyblok dropped it).
 */
export const linkHref = (link: LinkValue | null | undefined): string => {
  if (!link) return '#';
  const base = link.type === 'custom' ? safeHref(link.url) : docPath(link.reference?.value ?? null);
  const anchor = link.anchor?.trim().replace(/^#/, '');
  if (!base) return anchor ? `#${anchor}` : '#';
  return anchor ? `${base}#${anchor}` : base;
};

/** target/rel attributes for a link that should open in a new tab. */
export const linkTargetProps = (newTab: boolean | null | undefined) =>
  newTab ? { target: '_blank', rel: 'noopener noreferrer' } : {};
