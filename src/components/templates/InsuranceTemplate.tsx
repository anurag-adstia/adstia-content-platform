import { getArticleSummaries } from "@/cms";
import { BlockRenderer, Blocks } from "@/components/blocks/BlockRenderer";
import type { BlockContext } from "@/components/blocks/types";
import HeroSectionView from "@/components/bloks/HeroSectionView";
import { RichText } from "@/components/rich-text/RichText";
import ArticleLayoutView from "@/components/ui/ArticleLayoutView";
import { RelatedArticles } from "@/components/ui/RelatedArticles";
import { linkHref } from "@/lib/content/links";
import { asMedia } from "@/lib/content/media";
import { hasRichText } from "@/lib/content/richText";
import type { InsurancePage } from "@/payload/payload-types";

import {
  articleBylines,
  articleDates,
  heroBreadcrumbs,
  relatedArticlesProps,
  tocItems,
} from "./article";

/**
 * Insurance pages (guides and explainers). Same markup as the Storyblok template
 * (components/pages/Insurance.tsx): hero, intro sections, then content groups, each with its
 * table of contents and related articles.
 */
export async function InsuranceTemplate({ doc }: { doc: InsurancePage }) {
  const context: BlockContext = { productType: doc.productType, stateList: doc.stateList };
  const bylines = articleBylines(doc);
  const dates = articleDates(doc);
  const related = relatedArticlesProps("insurance-pages", doc, await getArticleSummaries());
  const hero = doc.heroSection;
  const button = hero?.button?.[0];
  const image = asMedia(hero?.image);

  return (
    <>
      <article itemScope className="insurance-page">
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
