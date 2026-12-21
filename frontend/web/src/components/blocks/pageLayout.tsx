import { getArticleSummaries } from '@/cms';
import { ArchiveBody } from '@/components/pages/ArchiveView';
import { KnowledgeBody } from '@/components/pages/KnowledgeView';
import {
  articleBylines,
  articleDates,
  heroBreadcrumbs,
  relatedArticlesProps,
} from '@/components/templates/article';
import { ArticleGroups } from '@/components/templates/ArticleGroups';
import { LegalTextPart } from '@/components/templates/LegalTemplate';
import { HeroContent } from '@/components/templates/PageHero';
import {
  archiveBodyProps,
  ColumnSectionPart,
  hubBodyProps,
} from '@/components/templates/SitePageTemplate';
import { pagePath } from '@/lib/content/paths';
import { studioRequest } from '@/lib/studio/store';

import type { BlockContext, BlockProps, ListingParams } from './types';

/**
 * The parts of a page as section blocks (dynamic-pages.md §3). Each renders the same part
 * component as the template it replaces, so a page moved onto them keeps its HTML. They read
 * the page from `context.page`; without one (a block shown on its own) they show what needs
 * no page: no bylines, dates or breadcrumbs, listings from the site's root.
 */

const NO_BYLINES = { authors: [], editors: [], reviewers: [] };
const FIRST_PAGE: ListingParams = { page: 1 };

/** The page's path, which listings link back to. */
const basePathOf = (context: BlockContext) => pagePath(context.page?.doc.path) ?? '/';

/** The block's context without the page: what the blocks inside a part get. */
const inner = ({ page: _page, ...context }: BlockContext): BlockContext => context;

/** The hero. What it shows of the page (bylines, dates, breadcrumbs) comes from the page. */
export function HeroBlock({ block, context }: BlockProps<'hero'>) {
  const doc = context.page?.doc;
  const bylines = doc ? articleBylines(doc) : NO_BYLINES;
  const content = (
    <HeroContent
      hero={block}
      context={inner(context)}
      breadcrumbs={
        doc ? heroBreadcrumbs({ heroSection: block, breadcrumbs: doc.breadcrumbs }) : null
      }
      bylines={bylines}
      author={bylines.authors[0]}
      dates={doc ? articleDates(doc) : {}}
      productType={doc?.productType ?? undefined}
    />
  );
  switch (context.page?.heroWrap) {
    case 'none':
      return content;
    case 'article':
      return (
        <header>
          <section className="heroSection" data-section="heroSection">
            {content}
          </section>
        </header>
      );
    default:
      return <header className="heroSection">{content}</header>;
  }
}

/** An article's content groups with their tables of contents, bylines and related articles. */
export async function ArticleBodyBlock({ block, context }: BlockProps<'articleBody'>) {
  const doc = context.page?.doc;
  const related = doc
    ? relatedArticlesProps(doc, await getArticleSummaries(), block)
    : { related: [], layout: block.relatedCardLayout ?? 'list' };
  const path = studioRequest().paths?.get(block);
  return (
    <ArticleGroups
      groups={block.groups}
      regionPath={path ? `${path}.groups` : 'groups'}
      context={inner(context)}
      page={doc?.body}
      related={related}
      postHeader={
        doc && block.showLastUpdatedBelowHero
          ? { bylines: articleBylines(doc), dates: articleDates(doc) }
          : null
      }
    />
  );
}

/** The knowledge hub's lists, or with ?tag= (or no lists) all articles, 12 a page. */
export async function ArticleHubBlock({ block, context }: BlockProps<'articleHub'>) {
  const props = await hubBodyProps(
    block.lists,
    basePathOf(context),
    context.page?.params ?? FIRST_PAGE,
  );
  return <KnowledgeBody {...props} />;
}

/** The archive's page type filter, as type keys: its page type, else its old template. */
const onlyTypeOf = (block: BlockProps<'articleArchive'>['block']): string[] | undefined => {
  const key =
    typeof block.onlyType === 'object' && block.onlyType ? block.onlyType.key : block.onlyTemplate;
  return key ? [key] : undefined;
};

/**
 * Articles (of one type, or all; optionally only those inside this page's address), a page at a
 * time, optionally filtered by ?tag=.
 */
export async function ArticleArchiveBlock({ block, context }: BlockProps<'articleArchive'>) {
  const props = await archiveBodyProps({
    basePath: basePathOf(context),
    params: context.page?.params ?? FIRST_PAGE,
    types: onlyTypeOf(block),
    perPage: block.perPage ?? 10,
    onlyUnder: block.onlyUnder ?? false,
  });
  return <ArchiveBody {...props} />;
}

/** A legal text. "Last updated" shows the page's last save, as the legal template does. */
export function LegalTextBlock({ block, context }: BlockProps<'legalText'>) {
  return (
    <LegalTextPart
      title={block.title}
      subtitle={block.subtitle}
      effectiveDate={block.effectiveDate}
      updatedAt={context.page?.doc.updatedAt}
      content={block.content}
    />
  );
}

/** A row of columns, as on the about page. */
export function ColumnSectionBlock({ block }: BlockProps<'columnSection'>) {
  return <ColumnSectionPart group={block} />;
}
