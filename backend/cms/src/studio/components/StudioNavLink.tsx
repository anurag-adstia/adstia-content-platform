'use client';

import Link from 'next/link';

/**
 * "Studio" at the top of Payload's sidebar (studio-in-admin.md §1), styled as Payload's own
 * links. Payload's screens never show the studio, so it is never the current page.
 */
export function StudioNavLink() {
  return (
    <Link className="nav__link" href="/admin/studio" id="nav-studio" prefetch={false}>
      <span className="nav__link-label">Studio</span>
    </Link>
  );
}
