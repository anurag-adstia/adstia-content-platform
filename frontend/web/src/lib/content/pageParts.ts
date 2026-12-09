import type { HeroBlock, LegalTextBlock, Page } from '@adstia/types';

/**
 * Parts of a page that more than its rendering reads (metadata, structured data): from the
 * page's body when it has one (dynamic-pages.md Phase 2), else from its template's fields.
 */

type Body = NonNullable<Page['body']>;
type BodyBlock<K extends Body[number]['blockType']> = Extract<Body[number], { blockType: K }>;

/** Whether the page is built from its body's sections (else from its template). */
export const hasBody = (doc: { body?: Page['body'] }): boolean => (doc.body?.length ?? 0) > 0;

const first = <K extends Body[number]['blockType']>(
  doc: { body?: Page['body'] },
  blockType: K,
): BodyBlock<K> | undefined =>
  doc.body?.find((block): block is BodyBlock<K> => block.blockType === blockType);

/** The page's hero: its body's first Hero block, or its hero group. */
export const heroOf = (doc: {
  body?: Page['body'];
  heroSection?: Pick<HeroBlock, 'subheading'> | null;
}): Pick<HeroBlock, 'subheading'> | null | undefined =>
  hasBody(doc) ? first(doc, 'hero') : doc.heroSection;

/** The page's legal text: its body's first Legal text block, or its legal fields. */
export const legalTextOf = (
  doc: Pick<Page, 'body' | 'title' | 'lastUpdated'>,
): Pick<LegalTextBlock, 'title' | 'lastUpdated'> | undefined =>
  hasBody(doc) ? first(doc, 'legalText') : doc;
