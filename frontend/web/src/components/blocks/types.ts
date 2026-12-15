import type { ReactNode } from 'react';

import type { Config, Page } from '@adstia/types';

/** Every block slug in the CMS. */
export type BlockSlug = keyof Config['blocks'];

/** The data of one block, as stored by Payload (has `blockType`). */
export type BlockData<K extends BlockSlug = BlockSlug> = Config['blocks'][K];

/**
 * Page values some blocks need (they were passed down the same way under Storyblok).
 * - productType, isCarrierPage: set by the page for its content sections only (see nestedContext).
 * - stateList: the page's state (two-letter code); carrier cards show that state's data. It reaches
 *   every block on the page, however deeply nested, as on Storyblok.
 * - page: the page itself, for section blocks (hero, article body...); nested blocks do not get it.
 */
export type BlockContext = {
  productType?: string | null;
  isCarrierPage?: boolean;
  stateList?: string | null;
  /** The page, for the section blocks of its body (dynamic-pages.md §3). Top level only. */
  page?: PageContext;
  /**
   * The anchors of the content sections of an article's groups, by block (tocAnchors in
   * templates/article.tsx): the id each one renders with, as its table of contents links it.
   */
  tocAnchors?: ReadonlyMap<object, string>;
};

/** Search parameters of the request: listings filter by ?tag= and page with ?page=. */
export type ListingParams = { tag?: string; page: number };

/** What a page's section blocks read of it: the document and the request's parameters. */
export type PageContext = {
  doc: Page;
  params: ListingParams;
  /**
   * How the Hero block is wrapped, as the old templates did (dynamic-pages.md Phase 2):
   * `<header class="heroSection">` (default), articles' `<header><section ...>`, or nothing.
   */
  heroWrap?: 'header' | 'article' | 'none';
};

const EMPTY_CONTEXT: BlockContext = Object.freeze({});

/**
 * Context for rich text nested inside container blocks (FAQ, accordion, tabs, cards, page section
 * intro...). On Storyblok only content sections passed the page's product type down to their
 * embedded blocks; everything nested deeper rendered without it. Kept that way so embedded carrier
 * cards and ZIP forms behave as before. The page's state is kept: Storyblok set it on every block.
 */
export const nestedContext = ({ stateList }: BlockContext): BlockContext =>
  stateList ? { stateList } : EMPTY_CONTEXT;

export type BlockProps<K extends BlockSlug> = { block: BlockData<K>; context: BlockContext };

export type BlockComponent<K extends BlockSlug> = (
  props: BlockProps<K>,
) => ReactNode | Promise<ReactNode>;

/** Block slug → renderer. Complete: a CMS block without a renderer fails the type check. */
export type BlockRegistry = { [K in BlockSlug]: BlockComponent<K> };
