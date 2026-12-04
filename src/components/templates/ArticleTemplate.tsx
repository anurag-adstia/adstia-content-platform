import { getArticleSummaries, type ArticleCollection } from "@/cms";
import { BlockRenderer, Blocks } from "@/components/blocks/BlockRenderer";
import type { BlockContext } from "@/components/blocks/types";
import HeroSectionView from "@/components/bloks/HeroSectionView";
import { RichText } from "@/components/rich-text/RichText";
import ArticleLayoutView from "@/components/ui/ArticleLayoutView";
import { RelatedArticles } from "@/components/ui/RelatedArticles";
import { linkHref } from "@/lib/content/links";
import { asMedia } from "@/lib/content/media";
import { hasRichText } from "@/lib/content/richText";
import type { CarrierPage, InsurancePage } from "@/payload/payload-types";

import {
  type ArticleDoc,
  articleBylines,
  articleDates,
  heroBreadcrumbs,
  relatedArticlesProps,
  tocItems,
} from "./article";

/** Insurance pages (guides and explainers): components/pages/Insurance.tsx on Storyblok. */
export const InsuranceTemplate = ({ doc }: { doc: InsurancePage }) => (
  <ArticleTemplate collection="insurance-pages" doc={doc} />
);

/** Carrier pages (insurance company reviews): components/pages/Carrier.tsx on Storyblok. */
export const CarrierTemplate = ({ doc }: { doc: CarrierPage }) => (
  <ArticleTemplate collection="carrier-pages" doc={doc} />
);

/**
 * Page context of each article type, as the Storyblok templates passed it:
 * - Insurance pages set the page's state on every block (carrier cards show that state's data).
 * - Carrier pages mark their blocks as being on a carrier page (compare buttons go to the quiz)
 *   and do not pass the state, although every live carrier page has one set.
 */
const pageContext = (collection: ArticleCollection, doc: ArticleDoc): BlockContext =>
  collection === "carrier-pages"
    ? { productType: doc.productType, isCarrierPage: true }
    : { productType: doc.productType, stateList: doc.stateList };

/**
 * Insurance and carrier pages: the same markup as the Storyblok templates. Hero, intro sections,
 * then content groups, each with its table of contents and related articles (from articles of
 * the same type).
 */
async function ArticleTemplate({
  collection,
  doc,
}: {
  collection: ArticleCollection;
  doc: ArticleDoc;
}) {
  const context = pageContext(collection, doc);
  const bylines = articleBylines(doc);
  const dates = articleDates(doc);
  const related = relatedArticlesProps(collection, doc, await getArticleSummaries(collection));
  const hero = doc.heroSection;
  const button = hero?.button?.[0];
  const image = asMedia(hero?.image);

  return (
    <>
      <article
        itemScope
        // Only the Storyblok carrier template set the type.
        itemType={collection === "carrier-pages" ? "https://schema.org/Article" : undefined}
        className="insurance-page"
      >
        <header>
          <section className="heroSection" data-section="heroSection">
            {hero && (
              <HeroSectionView
                hero={{
                  heroType: hero.heroType,
                  heroStyle: hero.heroStyle,
                  ctaType: hero.ctaType,
                  heading: hero.heading,
                  subheading: hero.subheading,
                  image: image?.url ? { url: image.url, alt: image.alt } : null,
                  heroHighlights: hero.heroHighlights?.map((highlight, index) => {
                    const icon = asMedia(highlight.icon);
                    return {
                      key: highlight.id ?? String(index),
                      text: highlight.text,
                      iconUrl: icon?.url,
                      iconAlt: icon?.alt,
                    };
                  }),
                  heroAuthor: hero.heroAuthor,
                  heroPublish: hero.heroPublish,
                  heroDisclaimer: hero.heroDisclaimer,
                  disclaimer: hasRichText(hero.disclaimer)
                    ? { content: <RichText value={hero.disclaimer} context={context} /> }
                    : null,
                }}
                button={
                  button
                    ? {
                        text: button.ButtonText,
                        href: linkHref(button.ButtonUrl),
                        width: button.buttonWidth ?? undefined,
                        variant: button.variant ?? undefined,
                      }
                    : null
                }
                form={hero.form?.[0]}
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
          ) : null
        )}
      </article>
    </>
  );
}
