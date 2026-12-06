/**
 * A person shown in a byline ("Written By", "Edited By", "Reviewed By"). Neutral shape, so the
 * view renders any author source.
 */
export type Byline = {
  key: string;
  name: string;
  /** Path of the author page, e.g. /author/jane-doe. */
  href: string;
  /** Unproxied image URL; the view proxies it. */
  imageUrl?: string | null;
  imageAlt?: string | null;
};

/** The bylines of an article, by role. */
export type Bylines = {
  authors: Byline[];
  editors: Byline[];
  reviewers: Byline[];
};
