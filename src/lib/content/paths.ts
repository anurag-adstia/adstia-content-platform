/** Site path for a stored full slug: "home" → "/", "car-insurance/geico" → "/car-insurance/geico". */
export const pagePath = (fullSlug: string | null | undefined): string | null => {
  const slug = fullSlug?.trim().replace(/^\/+|\/+$/g, "");
  if (!slug) return null;
  return slug === "home" ? "/" : `/${slug}`;
};

/** Site path of a populated relationship value (a page document), or null if not populated. */
export const docPath = (doc: unknown): string | null =>
  doc && typeof doc === "object" && "fullSlug" in doc
    ? pagePath((doc as { fullSlug?: string | null }).fullSlug)
    : null;
