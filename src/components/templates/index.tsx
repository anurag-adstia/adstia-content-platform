import type { ReactNode } from "react";

import type { PageMatch } from "@/cms";
import { findUnrenderedBlocks } from "@/components/blocks/coverage";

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
 * The native template for a CMS page, or null when the route should fall back to the
 * transitional Storyblok converter: the page type has no template yet, or the page uses a block
 * that has no native renderer yet (so a page is never shown with blocks missing). Grows template
 * by template in P2; when everything is ported, the fallback and the converter are removed.
 */
export const renderTemplate = (
  match: PageMatch,
  searchParams: SearchParams = {}
): ReactNode | null => {
  // Creating the element does not render it, so this is cheap even when we fall back.
  const template = selectTemplate(match, {
    tag: stringParam(searchParams.tag),
    page: pageParam(searchParams.page),
  });
  if (!template) return null;

  const unrendered = findUnrenderedBlocks(match.doc);
  if (unrendered.length) {
    if (process.env.NODE_ENV === "development") {
      console.info(
        `[templates] ${match.collection}/${match.doc.fullSlug} uses blocks without a native renderer (${unrendered.join(", ")}); using the Storyblok converter.`
      );
    }
    return null;
  }
  return template;
};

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
