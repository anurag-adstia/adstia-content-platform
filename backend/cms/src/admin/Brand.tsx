/**
 * The studio's mark ("A" on teal, then "studio"), in place of Payload's logo, so Payload's own
 * screens carry the same brand as the studio's sidebar. Styled in app/(payload)/custom.scss.
 */

/** On the login and other minimal pages. */
export function BrandLogo() {
  return (
    <span className="brand-logo">
      <span className="brand-mark" aria-hidden>
        A
      </span>
      <span className="brand-logo__name">studio</span>
      <span className="brand-logo__suffix">Adstia CMS</span>
    </span>
  );
}

/** In the header's breadcrumb (the link to the dashboard). */
export function BrandIcon() {
  return (
    <span className="brand-mark brand-mark--small" aria-label="Adstia CMS">
      A
    </span>
  );
}
