import type { Page, PageType } from '@adstia/types';

/**
 * A page's type (dynamic-pages.md §7), as the website reads it: populated with the page (depth
 * 1 or more), else unknown. Code tests a type's switches and key, never a template name.
 */

/** The page's type, when it came populated. */
export const pageTypeOf = (doc: Pick<Page, 'pageType'>): PageType | null =>
  typeof doc.pageType === 'object' && doc.pageType ? doc.pageType : null;

/**
 * The key of the page's type ("insurance"), unique on its site: what "of the same type" compares
 * (related articles, listings). Falls back to the old template until Phase 4b removes it.
 */
export const pageTypeKey = (
  doc: Pick<Page, 'pageType'> & { template?: Page['template'] },
): string => pageTypeOf(doc)?.key ?? doc.template ?? '';
