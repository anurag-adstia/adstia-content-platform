import { Blocks } from "@/components/blocks/BlockRenderer";
import { nestedContext, type BlockContext } from "@/components/blocks/types";
import SectionWrapperView from "@/components/bloks/SectionWrapperView";
import { RichText } from "@/components/rich-text/RichText";
import { mediaUrl } from "@/lib/content/media";
import { hasRichText } from "@/lib/content/richText";
import type { Page } from "@/payload/payload-types";

import { heroBreadcrumbs } from "./article";
import { PageHero } from "./PageHero";

/**
 * Site pages (the pages collection), by page type. Same markup as the Storyblok templates
 * (components/pages/Home.tsx and About.tsx). Their blocks get no page context: the Storyblok
 * templates passed none, not even the page's product type.
 */
const NO_CONTEXT: BlockContext = {};

/** The homepage: its sections, in order. */
export function HomeTemplate({ doc }: { doc: Page }) {
  return (
    <div className="homePage">
      <Blocks blocks={doc.sections} context={NO_CONTEXT} />
    </div>
  );
}

const NO_BYLINES = { authors: [], editors: [], reviewers: [] };

/**
 * The about page: hero with breadcrumbs (no bylines or dates), then rows of sections. Rich text
 * gets nested-block context, as the Storyblok renderer passed nothing to embedded blocks.
 */
export function AboutTemplate({ doc }: { doc: Page }) {
  const hero = doc.heroSection;
  const richText = (value: unknown) =>
    hasRichText(value) ? <RichText value={value} context={nestedContext(NO_CONTEXT)} /> : undefined;

  return (
    <article itemScope itemType="https://schema.org/AboutPage" className="aboutPage">
      {hero && (
        <header className="heroSection">
          <PageHero
            hero={hero}
            context={NO_CONTEXT}
            breadcrumbs={heroBreadcrumbs(doc)}
            bylines={NO_BYLINES}
            dates={{}}
          />
        </header>
      )}

      {doc.aboutSections?.map((group, index) => (
        <SectionWrapperView
          key={group.id ?? index}
          type={group.type}
          layout={group.layout}
          bgColor={group.bgColor}
          items={(group.sectionWrapper ?? []).map((item, itemIndex) => ({
            key: item.id ?? String(itemIndex),
            headline: item.headline,
            headlineSize: item.headlineSize,
            textAlign: item.textAlign,
            subheadline: richText(item.subheadline),
            paragraph: richText(item.paragraph),
            imageUrl: mediaUrl(item.image),
          }))}
        />
      ))}
    </article>
  );
}
