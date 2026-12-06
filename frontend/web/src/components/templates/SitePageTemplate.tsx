import type { Page } from '@adstia/types';

import { getListingSources } from '@/cms';
import { Blocks } from '@/components/blocks/BlockRenderer';
import { nestedContext, type BlockContext } from '@/components/blocks/types';
import ListArticleView from '@/components/bloks/ListArticleView';
import SectionWrapperView from '@/components/bloks/SectionWrapperView';
import ArchiveView from '@/components/pages/ArchiveView';
import KnowledgeView from '@/components/pages/KnowledgeView';
import { RichText } from '@/components/rich-text/RichText';
import { mediaUrl } from '@/lib/content/media';
import { pagePath } from '@/lib/content/paths';
import { selectListing, visibleTags } from '@/lib/content/listings';
import { hasRichText } from '@/lib/content/richText';

import { heroBreadcrumbs } from './article';
import { PageHero } from './PageHero';

/**
 * Site pages (home, about, knowledge hub, archive). Their blocks get no page context, as in the
 * legacy templates: not even the page's product type.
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

/** Search parameters of the request: listing pages filter by ?tag= and page with ?page=. */
export type ListingParams = { tag?: string; page: number };

/** Hero with breadcrumbs and no bylines or dates, as on the about page. */
const SiteHero = ({ doc }: { doc: Page }) =>
  doc.heroSection ? (
    <PageHero
      hero={doc.heroSection}
      context={NO_CONTEXT}
      breadcrumbs={heroBreadcrumbs(doc)}
      bylines={NO_BYLINES}
      dates={{}}
    />
  ) : null;

/**
 * The knowledge hub: its article lists (each the tag's 12 newest articles), or with ?tag= the
 * tag's articles, 12 a page. As on Storyblok, tag lists include every article type.
 */
export async function KnowledgeTemplate({ doc, params }: { doc: Page; params: ListingParams }) {
  const sources = await getListingSources();
  const basePath = pagePath(doc.path) ?? '/';

  return (
    <KnowledgeView
      hero={<SiteHero doc={doc} />}
      basePath={basePath}
      activeTag={params.tag}
      tags={visibleTags(sources)}
      listings={(doc.articleListing ?? []).map((listing, index) => (
        <ListArticleView
          key={listing.id ?? index}
          title={listing.title}
          tag={listing.tag}
          layout={listing.layout}
          basePath={basePath}
          articles={selectListing(sources, { tag: listing.tag ?? undefined, perPage: 12 })}
        />
      ))}
      gridArticles={selectListing(sources, {
        tag: params.tag,
        excludePath: basePath,
        page: params.page,
        perPage: 12,
      })}
    />
  );
}

/** The tag archive: insurance articles, 10 a page, optionally filtered by ?tag=. */
export async function ArchiveTemplate({ doc, params }: { doc: Page; params: ListingParams }) {
  const sources = await getListingSources();
  const basePath = pagePath(doc.path) ?? '/';

  return (
    <ArchiveView
      hero={doc.heroSection ? <SiteHero doc={doc} /> : undefined}
      basePath={basePath}
      activeTag={params.tag}
      tags={visibleTags(sources)}
      articles={selectListing(sources, {
        tag: params.tag,
        collections: ['insurance'],
        excludePath: basePath,
        page: params.page,
        perPage: 10,
      })}
    />
  );
}
