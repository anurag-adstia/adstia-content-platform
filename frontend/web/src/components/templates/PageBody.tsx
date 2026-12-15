import { TEMPLATE_BODY_SETTINGS } from '@adstia/blocks';
import type { Page } from '@adstia/types';
import type { ReactNode } from 'react';

import { getArticleSummaries } from '@/cms';
import { BlockRenderer } from '@/components/blocks/BlockRenderer';
import type { BlockContext, ListingParams, PageContext } from '@/components/blocks/types';
import ArticleLayoutView from '@/components/ui/ArticleLayoutView';
import { RelatedArticles } from '@/components/ui/RelatedArticles';
import { pageTypeOf } from '@/lib/content/pageType';

import { contentRuns, relatedArticlesProps, tocAnchors, tocItems } from './article';

/**
 * A page built from its body's sections (dynamic-pages.md Phase 2), for any kind of page: no
 * template decides what it shows. Its settings choose the wrapper (page style, schema type)
 * and what its blocks get (block context).
 */

type BlockContextKind = NonNullable<Page['blockContext']>;
type PageStyle = NonNullable<Page['pageStyle']>;

/** What a page passes to its blocks; "product" when unset. */
export function blockContextFor(
  kind: BlockContextKind | null | undefined,
  doc: Page,
): BlockContext {
  switch (kind) {
    case 'none':
      return {};
    case 'carrier':
      // Carrier pages mark their blocks (compare buttons go to the quiz) and pass no state.
      return { productType: doc.productType, isCarrierPage: true };
    default:
      // The page's state reaches every block (carrier cards show that state's data).
      return { productType: doc.productType, stateList: doc.stateList };
  }
}

type Settings = {
  pageStyle: PageStyle;
  schemaType?: NonNullable<Page['schemaType']>;
  blockContext: BlockContextKind;
};

const FALLBACK: Settings = { pageStyle: 'article', blockContext: 'product' };

/**
 * The page's body settings: each empty one from its page type's defaults (dynamic-pages.md §7),
 * else, for a page saved before page types, from its old template (until Phase 4b).
 */
export function bodySettings(doc: Page): Settings {
  const type = pageTypeOf(doc)?.defaults;
  const legacy = TEMPLATE_BODY_SETTINGS[doc.template ?? ''] ?? FALLBACK;
  return {
    pageStyle: doc.pageStyle ?? type?.pageStyle ?? legacy.pageStyle,
    schemaType: doc.schemaType ?? type?.schemaType ?? legacy.schemaType,
    blockContext: doc.blockContext ?? type?.blockContext ?? legacy.blockContext,
  };
}

const HERO_WRAP: Record<PageStyle, NonNullable<PageContext['heroWrap']>> = {
  home: 'header',
  about: 'header',
  hub: 'none',
  archive: 'header',
  article: 'article',
  legal: 'header',
};

/**
 * The wrapper of each page style, with the markup the old templates gave it, so a page moved
 * onto a body keeps its HTML. `itemType` is the page's schema type.
 */
function Wrapper({
  style,
  itemType,
  children,
}: {
  style: PageStyle;
  itemType: string | undefined;
  children: ReactNode;
}) {
  const scope = itemType ? { itemScope: true, itemType } : {};
  switch (style) {
    case 'home':
      return (
        <div {...scope} className="homePage">
          {children}
        </div>
      );
    case 'about':
      return (
        <article itemScope itemType={itemType} className="aboutPage">
          {children}
        </article>
      );
    case 'hub':
    case 'archive':
      return (
        <article {...scope} className="archivePage">
          {children}
        </article>
      );
    case 'legal':
      return (
        <article className="legalPage" itemScope itemType={itemType}>
          {children}
        </article>
      );
    default:
      return (
        <article itemScope itemType={itemType} className="insurance-page">
          {children}
        </article>
      );
  }
}

export function PageBody({ doc, params }: { doc: Page; params: ListingParams }) {
  const settings = bodySettings(doc);
  const context: BlockContext = {
    ...blockContextFor(settings.blockContext, doc),
    page: { doc, params, heroWrap: HERO_WRAP[settings.pageStyle] },
  };
  return (
    <Wrapper
      style={settings.pageStyle}
      itemType={settings.schemaType ? `https://schema.org/${settings.schemaType}` : undefined}
    >
      <BodyBlocks doc={doc} context={context} />
    </Wrapper>
  );
}

/**
 * The body's sections in order. Content blocks next to each other (Content Section, Carrier
 * Cards, Sources) show together in the article layout: table of contents on the left, related
 * articles on the right, as an Article body's group does. Each block keeps its own studio path.
 */
async function BodyBlocks({ doc, context }: { doc: Page; context: BlockContext }) {
  const parts = contentRuns(doc.body);
  const hasRun = parts.some((part) => 'run' in part);
  // Only a page with a run reads the article list (related articles). Their settings: the
  // Article body's (the ones editors see on such a page), else the page's own.
  const articleBody = doc.body?.find((block) => block.blockType === 'articleBody');
  const related = hasRun
    ? relatedArticlesProps(doc, await getArticleSummaries(), articleBody ?? doc)
    : null;
  // Anchors over the whole body: unique among the runs' and any Article body's sections.
  const anchors = tocAnchors(doc.body);
  // Content blocks read the page's state and product, not the page itself (as in Article body).
  const { page: _page, ...shared } = context;
  const sectionContext: BlockContext = { ...shared, tocAnchors: anchors };
  return parts.map((part, index) =>
    'run' in part ? (
      <ArticleLayoutView
        key={part.run[0]?.id ?? index}
        tocItems={tocItems({ contentSection: part.run }, anchors)}
        related={related && <RelatedArticles {...related} />}
      >
        {part.run.map((block, blockIndex) => (
          <BlockRenderer key={block.id ?? blockIndex} block={block} context={sectionContext} />
        ))}
      </ArticleLayoutView>
    ) : (
      <BlockRenderer key={part.block.id ?? index} block={part.block} context={context} />
    ),
  );
}
