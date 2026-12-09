import type { Page } from '@adstia/types';

import { getArticleSummaries } from '@/cms';
import { Blocks } from '@/components/blocks/BlockRenderer';
import type { BlockContext } from '@/components/blocks/types';

import { articleBylines, articleDates, heroBreadcrumbs, relatedArticlesProps } from './article';
import { ArticleGroups } from './ArticleGroups';
import { PageHero } from './PageHero';

/**
 * Page context of each article template, as the legacy templates passed it:
 * - Insurance pages set the page's state on every block (carrier cards show that state's data).
 * - Carrier pages mark their blocks as being on a carrier page (compare buttons go to the quiz)
 *   and do not pass the state.
 */
export const pageContext = (doc: Page): BlockContext =>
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

      <ArticleGroups
        groups={doc.contentSections}
        regionPath="contentSections"
        context={context}
        related={related}
        postHeader={doc.showLastUpdatedBelowHero ? { bylines, dates } : null}
      />
    </article>
  );
}
