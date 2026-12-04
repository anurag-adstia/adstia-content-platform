import type { ReactNode } from "react";

import type { PageMatch } from "@/cms";

import { pageParam, stringParam } from "@/lib/content/listings";

import { CarrierTemplate, InsuranceTemplate } from "./ArticleTemplate";
import { AuthorTemplate } from "./AuthorTemplate";
import { LegalTemplate } from "./LegalTemplate";
import {
  AboutTemplate,
  ArchiveTemplate,
  HomeTemplate,
  KnowledgeTemplate,
  type ListingParams,
} from "./SitePageTemplate";

/** The request's search parameters (?tag=, ?page= on listing pages). */
export type SearchParams = Record<string, string | string[] | undefined>;

/**
 * The native template for a CMS page, or null for a page type with no template (the route
 * then answers 404). A block without a renderer renders nothing in production and a notice in
 * development (BlockRenderer); the block registry is type-checked to cover every block.
 */
export const renderTemplate = (
  match: PageMatch,
  searchParams: SearchParams = {}
): ReactNode | null =>
  selectTemplate(match, {
    tag: stringParam(searchParams.tag),
    page: pageParam(searchParams.page),
  });

const selectTemplate = (match: PageMatch, params: ListingParams): ReactNode | null => {
  switch (match.collection) {
    case "insurance-pages":
      return <InsuranceTemplate doc={match.doc} />;
    case "carrier-pages":
      return <CarrierTemplate doc={match.doc} />;
    case "legal-pages":
      return <LegalTemplate doc={match.doc} />;
    case "authors":
      return <AuthorTemplate doc={match.doc} />;
    case "pages":
      switch (match.doc.pageType) {
        case "home":
          return <HomeTemplate doc={match.doc} />;
        case "about":
          return <AboutTemplate doc={match.doc} />;
        case "blog":
          return <KnowledgeTemplate doc={match.doc} params={params} />;
        case "archive":
          return <ArchiveTemplate doc={match.doc} params={params} />;
        default:
          return null;
      }
    default:
      return null;
  }
};
