import type { Page } from '@adstia/types';
import type { ReactNode } from 'react';

import { Blocks } from '@/components/blocks/BlockRenderer';
import type { BlockContext, ListingParams, PageContext } from '@/components/blocks/types';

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

/**
 * Settings a page leaves empty: what its template did. Transitional: page types bring their own
 * defaults in dynamic-pages.md Phase 4, and this goes with the template field.
 */
const TEMPLATE_DEFAULTS: Record<string, Settings> = {
  home: { pageStyle: 'home', blockContext: 'none' },
  about: { pageStyle: 'about', schemaType: 'AboutPage', blockContext: 'none' },
  blog: { pageStyle: 'hub', blockContext: 'none' },
  archive: { pageStyle: 'archive', blockContext: 'none' },
  insurance: { pageStyle: 'article', blockContext: 'product' },
  carrier: { pageStyle: 'article', schemaType: 'Article', blockContext: 'carrier' },
  legal: { pageStyle: 'legal', schemaType: 'WebPage', blockContext: 'none' },
};
const FALLBACK: Settings = { pageStyle: 'article', blockContext: 'product' };

/** The page's body settings, each empty one taken from its template's defaults. */
export function bodySettings(doc: Page): Settings {
  const defaults = TEMPLATE_DEFAULTS[doc.template ?? ''] ?? FALLBACK;
  return {
    pageStyle: doc.pageStyle ?? defaults.pageStyle,
    schemaType: doc.schemaType ?? defaults.schemaType,
    blockContext: doc.blockContext ?? defaults.blockContext,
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
      <Blocks blocks={doc.body} context={context} />
    </Wrapper>
  );
}
