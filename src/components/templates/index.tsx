import type { ReactNode } from "react";

import type { PageMatch } from "@/cms";

import { LegalTemplate } from "./LegalTemplate";

/**
 * The native template for a CMS page, or null if its page type is not ported yet (the route
 * then falls back to the transitional Storyblok adapter). Grows template by template in P2;
 * when every page type has one, the fallback and the adapter are removed.
 */
export const renderTemplate = (match: PageMatch): ReactNode | null => {
  switch (match.collection) {
    case "legal-pages":
      return <LegalTemplate doc={match.doc} />;
    default:
      return null;
  }
};
