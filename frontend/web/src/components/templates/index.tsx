import type { PageMatch } from '@adstia/sdk';
import type { ReactNode } from 'react';

import { pageParam, stringParam } from '@/lib/content/listings';
import { hasBody } from '@/lib/content/pageParts';

import { ArticleTemplate } from './ArticleTemplate';
import { AuthorTemplate } from './AuthorTemplate';
import { LegalTemplate } from './LegalTemplate';
import { PageBody } from './PageBody';
import {
  AboutTemplate,
  ArchiveTemplate,
  HomeTemplate,
  KnowledgeTemplate,
  type ListingParams,
} from './SitePageTemplate';

/** The request's search parameters (?tag=, ?page= on listing pages). */
export type SearchParams = Record<string, string | string[] | undefined>;

/**
 * The template for a routable document: authors have their own, pages pick one with their
 * `template` field. Returns null for an unknown template (the route then answers 404).
 */
export const renderTemplate = (
  match: PageMatch,
  searchParams: SearchParams = {},
): ReactNode | null => {
  if (match.collection === 'authors') return <AuthorTemplate doc={match.doc} />;

  const doc = match.doc;
  const params: ListingParams = {
    tag: stringParam(searchParams.tag),
    page: pageParam(searchParams.page),
  };
  // A page with sections is built from them, whatever its template (dynamic-pages.md Phase 2).
  // PAGE_BODY=off renders the old templates instead: the parity check, and a way back (§6).
  if (process.env.PAGE_BODY !== 'off' && hasBody(doc))
    return <PageBody doc={doc} params={params} />;
  switch (doc.template) {
    case 'home':
      return <HomeTemplate doc={doc} />;
    case 'about':
      return <AboutTemplate doc={doc} />;
    case 'blog':
      return <KnowledgeTemplate doc={doc} params={params} />;
    case 'archive':
      return <ArchiveTemplate doc={doc} params={params} />;
    case 'insurance':
    case 'carrier':
      return <ArticleTemplate doc={doc} />;
    case 'legal':
      return <LegalTemplate doc={doc} />;
    default:
      return null;
  }
};
