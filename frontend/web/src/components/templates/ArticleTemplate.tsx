import type { Page } from '@adstia/types';

import { getArticleSummaries } from '@/cms';
import { BlockRenderer, Blocks } from '@/components/blocks/BlockRenderer';
import type { BlockContext } from '@/components/blocks/types';
import ArticleLayoutView from '@/components/ui/ArticleLayoutView';
import { RelatedArticles } from '@/components/ui/RelatedArticles';

import {
  articleBylines,
  articleDates,
  heroBreadcrumbs,
  relatedArticlesProps,
  tocItems,
} from './article';
import { PageHero } from './PageHero';
import { StudioRegion } from '@/components/studio/StudioRegion';

/**
 * Page context of each article template, as the legacy templates passed it:
 * - Insurance pages set the page's state on every block (carrier cards show that state's data).
 * - Carrier pages mark their blocks as being on a carrier page (compare buttons go to the quiz)
 *   and do not pass the state.
 */
const pageContext = (doc: Page): BlockContext =>
  doc.template === 'carrier'
    ? { productType: doc.productType, isCarrierPage: true }
    : { productType: doc.productType, stateList: doc.stateList };

/**
 * Insurance guides and carrier reviews: hero, intro sections, then content groups, each with
 * its table of contents and related articles.
 */
export async function ArticleTemplate({ doc }: { doc: Page }) {
  const context = pageContext(doc);
  const bylines = articleBylines(doc);
  const dates = articleDates(doc);
  const related = relatedArticlesProps(doc, await getArticleSummaries());
  const hero = doc.heroSection;

  return (
    <article
      itemScope
      itemType={doc.template === 'carrier' ? 'https://schema.org/Article' : undefined}
      className="insurance-page"
    >
      <header>
        <section className="heroSection" data-section="heroSection">
          {hero && (
            <PageHero
              hero={hero}
              context={context}
              breadcrumbs={heroBreadcrumbs(doc)}
              bylines={bylines}
              author={bylines.authors[0]}
              dates={dates}
              productType={doc.productType ?? undefined}
            />
          )}
        </section>
      </header>

      <Blocks blocks={doc.pageSection} context={context} />

      {doc.contentSections?.map((group, index) =>
        group.contentSection?.length ? (
          <StudioRegion
            key={group.id ?? index}
            path={`contentSections.${index}`}
            label="Section group"
          >
            <ArticleLayoutView
              key={group.id ?? index}
              tocItems={tocItems(group)}
              postHeader={doc.showLastUpdatedBelowHero ? { bylines, dates } : null}
              bgColor={group.bgColor}
              padding={group.padding}
              related={<RelatedArticles {...related} />}
            >
              {group.contentSection.map((block, blockIndex) => (
                <BlockRenderer key={block.id ?? blockIndex} block={block} context={context} />
              ))}
            </ArticleLayoutView>
          </StudioRegion>
        ) : null,
      )}
    </article>
  );
}
